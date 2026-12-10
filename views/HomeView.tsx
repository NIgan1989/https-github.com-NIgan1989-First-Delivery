import React, { useMemo } from 'react';
import { Equipment, RentRequest, RequestStatus, User } from '../types';
import { Icons } from '../components/Icons';
import { getPhase, maintenanceDue } from '../lib/rental';
import { Notice, timeAgo } from '../lib/notifications';
import { useLanguage } from '../context/LanguageContext';

const greetingKey = () => {
  const h = new Date().getHours();
  return h < 5 ? 'home.night' : h < 12 ? 'home.morning' : h < 18 ? 'home.day' : 'home.evening';
};
const fmtWith = (locale: string) => (d: string) => new Date(d).toLocaleString(locale, { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });
const sameDay = (a: Date, b: Date) => a.toDateString() === b.toDateString();
const toneCls: Record<string, string> = {
  accent: 'bg-brand-100 text-brand-800',
  success: 'bg-emerald-50 text-emerald-600',
  warning: 'bg-amber-50 text-amber-600',
  error: 'bg-rose-50 text-rose-600',
  neutral: 'bg-gray-100 text-gray-600',
};

const SectionHead: React.FC<{ title: string; count?: number; action?: string; onAction?: () => void }> = ({ title, count, action, onAction }) => (
  <div className="flex items-end justify-between mt-8 mb-3">
    <h2 className="text-lg font-semibold text-gray-900 m-0">
      {title}{count != null && <span className="ml-2 text-gray-400 font-medium tabular">{count}</span>}
    </h2>
    {action && <button onClick={onAction} className="text-sm font-medium text-accent inline-flex items-center gap-0.5">{action}<Icons.ChevronRight size={15} /></button>}
  </div>
);

export const NoticeRow: React.FC<{ n: Notice; unread: boolean; onClick: () => void }> = ({ n, unread, onClick }) => {
  const { t } = useLanguage();
  const Icon = Icons[n.icon];
  return (
    <button onClick={onClick} className="w-full flex items-start gap-3 px-4 py-3.5 text-left hover:bg-gray-50 active:bg-gray-100 transition-colors">
      <span className={`w-10 h-10 rounded-2xl flex items-center justify-center shrink-0 ${toneCls[n.tone]}`}><Icon size={19} /></span>
      <span className="min-w-0 flex-1">
        <span className="flex items-center gap-2">
          <span className={`text-[15px] truncate ${unread ? 'font-semibold text-gray-900' : 'font-medium text-gray-800'}`}>{n.title}</span>
        </span>
        <span className="block text-[13px] text-gray-500 line-clamp-2">{n.body}</span>
        <span className="block text-[12px] text-gray-400 mt-0.5">{timeAgo(n.at)}</span>
      </span>
      {unread && <span className="w-2.5 h-2.5 rounded-full bg-brand-500 mt-2 shrink-0" aria-label={t('home.new')} />}
    </button>
  );
};

const Row: React.FC<{ icon: React.ReactNode; tint: string; title: string; sub: string; right?: React.ReactNode; onClick: () => void }> = ({ icon, tint, title, sub, right, onClick }) => (
  <button onClick={onClick} className="w-full flex items-center gap-3 px-4 py-3 text-left hover:bg-gray-50 active:bg-gray-100 transition-colors">
    <span className={`w-10 h-10 rounded-2xl flex items-center justify-center shrink-0 ${tint}`}>{icon}</span>
    <span className="min-w-0 flex-1">
      <span className="block text-[15px] font-medium text-gray-900 truncate">{title}</span>
      <span className="block text-[13px] text-gray-500 truncate">{sub}</span>
    </span>
    {right}
    <Icons.ChevronRight size={18} className="text-gray-300 shrink-0" />
  </button>
);

interface TodayProps {
  user: User;
  requests: RentRequest[];
  equipmentList: Equipment[];
  onNavigate: (view: string) => void;
}

/**
 * Admin «Сегодня»: only what needs a decision or an action today.
 * Reports live in «Отчёты», the fleet in «Парк», the full request list in «Заявки».
 */
export const HomeView: React.FC<TodayProps> = ({ user, requests, equipmentList, onNavigate }) => {
  const { t, locale } = useLanguage();
  const fmt = fmtWith(locale);
  const time = (d: string) => new Date(d).toLocaleTimeString(locale, { hour: '2-digit', minute: '2-digit' });
  const firstName = (user.name || '').split(' ')[0];
  const now = new Date();

  // Not memoized: depends on the clock, and the app re-renders every minute
  const pending = requests
    .filter(r => r.status === RequestStatus.PENDING && new Date(r.endDate) > now)
    .sort((a, b) => +new Date(a.startDate) - +new Date(b.startDate));
  const starts = requests.filter(r => r.status === RequestStatus.APPROVED && sameDay(new Date(r.startDate), now));
  const returns = requests.filter(r => r.status === RequestStatus.APPROVED && sameDay(new Date(r.endDate), now));
  const maint = equipmentList.filter(e => maintenanceDue(e).overdue);
  const moves = [
    ...starts.map(r => ({ r, kind: 'start' as const, at: r.startDate })),
    ...returns.map(r => ({ r, kind: 'return' as const, at: r.endDate })),
  ].sort((a, b) => +new Date(a.at) - +new Date(b.at));
  const allClear = !pending.length && !moves.length && !maint.length;

  return (
    <div className="max-w-3xl">
      <header className="mb-5">
        <p className="text-sm text-gray-500 m-0">{now.toLocaleDateString(locale, { weekday: 'long', day: 'numeric', month: 'long' })}</p>
        <h1 className="text-[28px] sm:text-3xl font-bold tracking-tight text-gray-900 mt-0.5 mb-0">{t(greetingKey())}, {firstName}</h1>
      </header>

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        {[
          { label: t('home.pending'), value: pending.length, icon: <Icons.Inbox size={20} />, tint: 'bg-brand-100 text-brand-800', go: 'my_requests', hot: pending.length > 0 },
          { label: t('home.starts_today'), value: starts.length, icon: <Icons.Truck size={20} />, tint: 'bg-sky-50 text-sky-600', go: 'calendar' },
          { label: t('home.returns_today'), value: returns.length, icon: <Icons.Clock size={20} />, tint: 'bg-violet-50 text-violet-600', go: 'calendar' },
          { label: t('home.maint_due'), value: maint.length, icon: <Icons.Wrench size={20} />, tint: 'bg-rose-50 text-rose-600', go: 'admin_equipment' },
        ].map(k => (
          <button key={k.label} onClick={() => onNavigate(k.go)} className={`card-interactive p-4 text-left ${k.hot ? 'ring-2 ring-brand-400/70' : ''}`}>
            <span className={`w-10 h-10 rounded-2xl flex items-center justify-center ${k.tint}`}>{k.icon}</span>
            <span className="block text-3xl font-bold tabular mt-3 text-gray-900">{k.value}</span>
            <span className="block text-[13px] text-gray-500">{k.label}</span>
          </button>
        ))}
      </div>

      {allClear && (
        <div className="mt-8 card p-8 text-center">
          <span className="mx-auto w-14 h-14 rounded-2xl bg-emerald-50 text-emerald-600 flex items-center justify-center"><Icons.CheckCircle size={26} /></span>
          <p className="text-lg font-semibold text-gray-900 mt-4 mb-1">{t('home.all_clear')}</p>
          <p className="text-sm text-gray-500 m-0">{t('home.all_clear_sub')}</p>
        </div>
      )}

      {pending.length > 0 && (
        <>
          <SectionHead title={t('home.pending')} count={pending.length} action={t('home.all_requests')} onAction={() => onNavigate('my_requests')} />
          <div className="card overflow-hidden divide-y divide-gray-100">
            {pending.slice(0, 5).map(r => (
              <Row key={r.id} onClick={() => onNavigate('my_requests')}
                icon={<Icons.Inbox size={19} />} tint={toneCls.accent}
                title={r.equipmentName}
                sub={`${r.userName}${r.userCompany ? ` · ${r.userCompany}` : ''} · ${fmt(r.startDate)}`}
                right={<span className="text-sm font-semibold tabular text-gray-900 shrink-0">{r.totalPrice.toLocaleString(locale)} ₸</span>} />
            ))}
          </div>
        </>
      )}

      {moves.length > 0 && (
        <>
          <SectionHead title={t('home.moves')} count={moves.length} action={t('page.calendar')} onAction={() => onNavigate('calendar')} />
          <div className="card overflow-hidden divide-y divide-gray-100">
            {moves.map(({ r, kind, at }) => (
              <Row key={r.id + kind} onClick={() => onNavigate('my_requests')}
                icon={kind === 'start' ? <Icons.Truck size={19} /> : <Icons.Clock size={19} />}
                tint={kind === 'start' ? 'bg-sky-50 text-sky-600' : 'bg-violet-50 text-violet-600'}
                title={r.equipmentName}
                sub={`${t(kind === 'start' ? 'home.move_start' : 'home.move_return', { time: time(at) })} · ${r.userName}${getPhase(r) === 'ACTIVE' && kind === 'start' ? ` · ${t('home.already_running')}` : ''}`} />
            ))}
          </div>
        </>
      )}

      {maint.length > 0 && (
        <>
          <SectionHead title={t('home.maint_due')} count={maint.length} action={t('page.admin_equipment')} onAction={() => onNavigate('admin_equipment')} />
          <div className="card overflow-hidden divide-y divide-gray-100">
            {maint.slice(0, 5).map(e => (
              <Row key={e.id} onClick={() => onNavigate('admin_equipment')}
                icon={<Icons.Wrench size={19} />} tint={toneCls.error}
                title={e.name} sub={(d => d.days == null ? t('home.maint_never') : t('home.maint_days', { n: d.days }))(maintenanceDue(e))} />
            ))}
          </div>
        </>
      )}
    </div>
  );
};

/**
 * Partner: a slim strip above the equipment list while a rental is under review, approved or running.
 * The full card lives in «Аренды»; this only points there.
 */
export const ActiveRentalBanner: React.FC<{ requests: RentRequest[]; userId: string; onOpen: () => void }> = ({ requests, userId, onOpen }) => {
  const { t, locale } = useLanguage();
  const fmt = fmtWith(locale);
  const current = useMemo(() => {
    const rank = { ACTIVE: 0, APPROVED: 1, SENT: 2 } as Record<string, number>;
    return requests
      .filter(r => r.userId === userId && getPhase(r) in rank)
      .sort((a, b) => rank[getPhase(a)] - rank[getPhase(b)] || +new Date(a.startDate) - +new Date(b.startDate))[0];
  }, [requests, userId]);
  if (!current) return null;
  const phase = getPhase(current);
  const label = t(phase === 'ACTIVE' ? 'home.ph_active' : phase === 'APPROVED' ? 'home.ph_approved' : 'home.ph_review');
  return (
    <button onClick={onOpen} className="w-full mb-4 card-interactive px-4 py-3 flex items-center gap-3 text-left">
      <span className={`w-2.5 h-2.5 rounded-full shrink-0 ${phase === 'ACTIVE' ? 'bg-emerald-500 animate-pulse' : phase === 'APPROVED' ? 'bg-brand-500' : 'bg-amber-400'}`} />
      <span className="min-w-0 flex-1">
        <span className="block text-[13px] text-gray-500">{label}</span>
        <span className="block text-[15px] font-semibold text-gray-900 truncate">{current.equipmentName} · {fmt(current.startDate)}</span>
      </span>
      <span className="text-sm font-medium text-accent shrink-0">{t('home.open')}</span>
      <Icons.ChevronRight size={18} className="text-accent shrink-0" />
    </button>
  );
};
