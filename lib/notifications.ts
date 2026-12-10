import { useEffect, useMemo, useState } from 'react';
import { Equipment, RentRequest, RequestStatus } from '../types';
import { getPhase, maintenanceDue } from './rental';
import { Icons } from '../components/Icons';

export type Tone = 'accent' | 'success' | 'warning' | 'error' | 'neutral';

export interface Notice {
  key: string;            // stable id: changes when the underlying state changes
  title: string;
  body: string;
  at: Date;               // used for sorting and the "2 ч назад" label
  icon: keyof typeof Icons;
  tone: Tone;
  target: string;         // view to open on tap
  group: 'action' | 'recent';
}

const SEEN_KEY = 'fd_notif_seen';
const SEEN_EVENT = 'fd-notif-seen';
const readSeen = (): string[] => { try { return JSON.parse(localStorage.getItem(SEEN_KEY) || '[]'); } catch { return []; } };

const fmt = (d: string) => new Date(d).toLocaleString('ru-RU', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });
const H = 3600000;

/** Notifications are derived from live data (requests, fleet), so they need no extra table. */
export const buildNotices = (requests: RentRequest[], equipment: Equipment[], userId: string, isAdmin: boolean, now = new Date()): Notice[] => {
  const out: Notice[] = [];
  const t = now.getTime();
  const recent = (d: string) => Math.abs(new Date(d).getTime() - t) < 30 * 24 * H;

  if (isAdmin) {
    for (const r of requests) {
      const phase = getPhase(r, now);
      const s = new Date(r.startDate).getTime(), e = new Date(r.endDate).getTime();
      if (r.status === RequestStatus.PENDING && e > t)
        out.push({ key: `${r.id}:pending`, title: `Новая заявка: ${r.equipmentName}`, body: `${r.userName}${r.userCompany ? ` · ${r.userCompany}` : ''} · с ${fmt(r.startDate)}`, at: new Date(r.startDate), icon: 'Inbox', tone: 'accent', target: 'my_requests', group: 'action' });
      else if (phase === 'APPROVED' && s - t < 24 * H)
        out.push({ key: `${r.id}:start`, title: `Выезд скоро: ${r.equipmentName}`, body: `${r.userName} · ${fmt(r.startDate)}. Подготовьте путевой лист`, at: new Date(r.startDate), icon: 'Truck', tone: 'warning', target: 'my_requests', group: 'action' });
      else if (phase === 'ACTIVE' && e - t < 24 * H)
        out.push({ key: `${r.id}:return`, title: `Возврат сегодня: ${r.equipmentName}`, body: `${r.userName} · до ${fmt(r.endDate)}`, at: new Date(r.endDate), icon: 'Clock', tone: 'warning', target: 'calendar', group: 'action' });
    }
    const due = equipment.filter(eq => maintenanceDue(eq, now).overdue);
    if (due.length) {
      const sig = due.map(e => `${e.id}@${e.lastMaintenanceDate || ''}`).sort().join(',');
      out.push({ key: `maint:${sig}`, title: due.length === 1 ? `Нужно ТО: ${due[0].name}` : `Нужно ТО: ${due.length} ед. техники`, body: due.slice(0, 3).map(e => e.name).join(', ') + (due.length > 3 ? '…' : ''), at: now, icon: 'Wrench', tone: 'error', target: 'admin_equipment', group: 'recent' });
    }
  } else {
    for (const r of requests.filter(x => x.userId === userId)) {
      if (!recent(r.startDate) && !recent(r.endDate)) continue;
      const phase = getPhase(r, now);
      const map: Record<string, Omit<Notice, 'key' | 'at' | 'target' | 'group'> & { group?: Notice['group'] }> = {
        SENT: { title: 'Заявка на рассмотрении', body: `${r.equipmentName} · с ${fmt(r.startDate)}`, icon: 'Clock', tone: 'neutral' },
        APPROVED: { title: 'Заявка одобрена', body: `${r.equipmentName} · подача ${fmt(r.startDate)}`, icon: 'CheckCircle', tone: 'success', group: 'action' },
        ACTIVE: { title: 'Аренда идёт', body: `${r.equipmentName} · до ${fmt(r.endDate)}`, icon: 'Truck', tone: 'accent', group: 'action' },
        REJECTED: { title: 'Заявка отклонена', body: `${r.equipmentName} · выберите другое время или технику`, icon: 'XCircle', tone: 'error' },
        DONE: { title: 'Аренда завершена', body: `${r.equipmentName} · можно повторить в один тап`, icon: 'Repeat', tone: 'neutral' },
      };
      const n = map[phase];
      out.push({ ...n, key: `${r.id}:${phase}`, at: new Date(phase === 'DONE' ? r.endDate : r.startDate), target: 'my_requests', group: n.group || 'recent' });
    }
  }
  return out.sort((a, b) => (a.group === b.group ? b.at.getTime() - a.at.getTime() : a.group === 'action' ? -1 : 1));
};

export const useNotices = (requests: RentRequest[], equipment: Equipment[], userId: string, isAdmin: boolean) => {
  const [seen, setSeen] = useState<string[]>(readSeen);
  // Phases depend on the clock (approved → active → done, 24h reminders): re-evaluate every minute
  const [tick, setTick] = useState(0);
  useEffect(() => { const t = setInterval(() => setTick(x => x + 1), 60000); return () => clearInterval(t); }, []);
  useEffect(() => {
    const sync = () => setSeen(readSeen());
    window.addEventListener(SEEN_EVENT, sync);
    return () => window.removeEventListener(SEEN_EVENT, sync);
  }, []);
  const items = useMemo(() => buildNotices(requests, equipment, userId, isAdmin), [requests, equipment, userId, isAdmin, tick]);
  const unread = items.filter(n => !seen.includes(n.key)).length;
  const markAllRead = () => {
    const keys = Array.from(new Set([...readSeen(), ...items.map(n => n.key)])).slice(-500);
    try { localStorage.setItem(SEEN_KEY, JSON.stringify(keys)); } catch {}
    window.dispatchEvent(new Event(SEEN_EVENT));
  };
  return { items, unread, isUnread: (k: string) => !seen.includes(k), markAllRead };
};

export const timeAgo = (d: Date, now = new Date()) => {
  const diff = now.getTime() - d.getTime();
  const abs = Math.abs(diff);
  const m = Math.round(abs / 60000), h = Math.round(abs / H), days = Math.round(abs / (24 * H));
  const v = abs < H ? `${Math.max(1, m)} мин` : abs < 24 * H ? `${h} ч` : `${days} дн`;
  return diff >= 0 ? `${v} назад` : `через ${v}`;
};
