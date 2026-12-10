import { useEffect, useMemo, useState } from 'react';
import { Equipment, RentRequest, RequestStatus } from '../types';
import { getPhase, maintenanceDue } from './rental';
import { Icons } from '../components/Icons';
import { translate, getLanguage, localeOf } from '../context/LanguageContext';
import type { Language } from '../locales/translations';

export type Tone = 'accent' | 'success' | 'warning' | 'error' | 'neutral';

export interface Notice {
  key: string;            // stable id: changes when the underlying state changes
  title: string;
  body: string;
  at: Date;               // used for sorting and the "2 h ago" label
  icon: keyof typeof Icons;
  tone: Tone;
  target: string;         // view to open on tap
  group: 'action' | 'recent';
}

const SEEN_KEY = 'fd_notif_seen';
const SEEN_EVENT = 'fd-notif-seen';
const readSeen = (): string[] => { try { return JSON.parse(localStorage.getItem(SEEN_KEY) || '[]'); } catch { return []; } };

const H = 3600000;

/** Notifications are derived from live data (requests, fleet), so they need no extra table. */
export const buildNotices = (requests: RentRequest[], equipment: Equipment[], userId: string, isAdmin: boolean, now = new Date(), lang: Language = getLanguage()): Notice[] => {
  const tr = (k: string, v?: Record<string, string | number>) => translate(lang, `notice.${k}`, v);
  const fmt = (d: string) => new Date(d).toLocaleString(localeOf(lang), { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });
  const out: Notice[] = [];
  const t = now.getTime();
  const recent = (d: string) => Math.abs(new Date(d).getTime() - t) < 30 * 24 * H;

  if (isAdmin) {
    for (const r of requests) {
      const phase = getPhase(r, now);
      const s = new Date(r.startDate).getTime(), e = new Date(r.endDate).getTime();
      if (r.status === RequestStatus.PENDING && e > t)
        out.push({ key: `${r.id}:pending`, title: tr('new_request', { name: r.equipmentName }), body: `${r.userName}${r.userCompany ? ` · ${r.userCompany}` : ''} · ${tr('from', { date: fmt(r.startDate) })}`, at: new Date(r.startDate), icon: 'Inbox', tone: 'accent', target: 'my_requests', group: 'action' });
      else if (phase === 'APPROVED' && s - t < 24 * H)
        out.push({ key: `${r.id}:start`, title: tr('start_soon', { name: r.equipmentName }), body: `${r.userName} · ${fmt(r.startDate)}. ${tr('prepare_waybill')}`, at: new Date(r.startDate), icon: 'Truck', tone: 'warning', target: 'my_requests', group: 'action' });
      else if (phase === 'ACTIVE' && e - t < 24 * H)
        out.push({ key: `${r.id}:return`, title: tr('return_today', { name: r.equipmentName }), body: `${r.userName} · ${tr('until', { date: fmt(r.endDate) })}`, at: new Date(r.endDate), icon: 'Clock', tone: 'warning', target: 'calendar', group: 'action' });
    }
    const due = equipment.filter(eq => maintenanceDue(eq, now).overdue);
    if (due.length) {
      const sig = due.map(e => `${e.id}@${e.lastMaintenanceDate || ''}`).sort().join(',');
      out.push({ key: `maint:${sig}`, title: due.length === 1 ? tr('maint_one', { name: due[0].name }) : tr('maint_many', { n: due.length }), body: due.slice(0, 3).map(e => e.name).join(', ') + (due.length > 3 ? '…' : ''), at: now, icon: 'Wrench', tone: 'error', target: 'admin_equipment', group: 'recent' });
    }
  } else {
    for (const r of requests.filter(x => x.userId === userId)) {
      if (!recent(r.startDate) && !recent(r.endDate)) continue;
      const phase = getPhase(r, now);
      const map: Record<string, Omit<Notice, 'key' | 'at' | 'target' | 'group'> & { group?: Notice['group'] }> = {
        SENT: { title: tr('sent'), body: `${r.equipmentName} · ${tr('from', { date: fmt(r.startDate) })}`, icon: 'Clock', tone: 'neutral' },
        APPROVED: { title: tr('approved'), body: `${r.equipmentName} · ${tr('delivery', { date: fmt(r.startDate) })}`, icon: 'CheckCircle', tone: 'success', group: 'action' },
        ACTIVE: { title: tr('active'), body: `${r.equipmentName} · ${tr('until', { date: fmt(r.endDate) })}`, icon: 'Truck', tone: 'accent', group: 'action' },
        REJECTED: { title: tr('rejected'), body: `${r.equipmentName} · ${tr('rejected_body')}`, icon: 'XCircle', tone: 'error' },
        DONE: { title: tr('done'), body: `${r.equipmentName} · ${tr('done_body')}`, icon: 'Repeat', tone: 'neutral' },
      };
      const n = map[phase];
      out.push({ ...n, key: `${r.id}:${phase}`, at: new Date(phase === 'DONE' ? r.endDate : r.startDate), target: 'my_requests', group: n.group || 'recent' });
    }
  }
  return out.sort((a, b) => (a.group === b.group ? b.at.getTime() - a.at.getTime() : a.group === 'action' ? -1 : 1));
};

export const useNotices = (requests: RentRequest[], equipment: Equipment[], userId: string, isAdmin: boolean, lang: Language = getLanguage()) => {
  const [seen, setSeen] = useState<string[]>(readSeen);
  // Phases depend on the clock (approved → active → done, 24h reminders): re-evaluate every minute
  const [tick, setTick] = useState(0);
  useEffect(() => { const t = setInterval(() => setTick(x => x + 1), 60000); return () => clearInterval(t); }, []);
  useEffect(() => {
    const sync = () => setSeen(readSeen());
    window.addEventListener(SEEN_EVENT, sync);
    return () => window.removeEventListener(SEEN_EVENT, sync);
  }, []);
  const items = useMemo(() => buildNotices(requests, equipment, userId, isAdmin, new Date(), lang), [requests, equipment, userId, isAdmin, tick, lang]);
  const unread = items.filter(n => !seen.includes(n.key)).length;
  const markAllRead = () => {
    const keys = Array.from(new Set([...readSeen(), ...items.map(n => n.key)])).slice(-500);
    try { localStorage.setItem(SEEN_KEY, JSON.stringify(keys)); } catch {}
    window.dispatchEvent(new Event(SEEN_EVENT));
  };
  return { items, unread, isUnread: (k: string) => !seen.includes(k), markAllRead };
};

export const timeAgo = (d: Date, now = new Date(), lang: Language = getLanguage()) => {
  const tr = (k: string, v: Record<string, string | number>) => translate(lang, `notice.${k}`, v);
  const diff = now.getTime() - d.getTime();
  const abs = Math.abs(diff);
  const m = Math.round(abs / 60000), h = Math.round(abs / H), days = Math.round(abs / (24 * H));
  const v = abs < H ? tr('min', { n: Math.max(1, m) }) : abs < 24 * H ? tr('hour', { n: h }) : tr('day', { n: days });
  return diff >= 0 ? tr('ago', { v }) : tr('in', { v });
};
