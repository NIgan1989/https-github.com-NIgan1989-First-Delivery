import React, { useMemo } from 'react';
import { Equipment, EquipmentType, RentRequest, RequestStatus, User } from '../types';
import { Icons, WhatsAppIcon } from '../components/Icons';
import { getPhase, maintenanceDue, useFavorites } from '../lib/rental';
import { Notice, timeAgo } from '../lib/notifications';
import { SUPPORT_WHATSAPP_URL } from '../components/navItems';
import { useLanguage } from '../context/LanguageContext';

interface Props {
  user: User;
  isAdmin: boolean;
  requests: RentRequest[];
  equipmentList: Equipment[];
  notices: Notice[];
  isUnread: (key: string) => boolean;
  onNavigate: (view: string) => void;
  onOpenEquipment: (eq: Equipment) => void;
  onOpenSearch: () => void;
  onPrimaryAction: () => void;
  /** Catalog with the «Избранное» filter on */
  onOpenFavorites: () => void;
  /** Admin: the full reports dashboard rendered under the "today" summary */
  adminDashboard?: React.ReactNode;
}

const greetingKey = () => {
  const h = new Date().getHours();
  return h < 5 ? 'home.night' : h < 12 ? 'home.morning' : h < 18 ? 'home.day' : 'home.evening';
};
const sameDay = (a: Date, b: Date) => a.toDateString() === b.toDateString();
const toneCls: Record<string, string> = {
  accent: 'bg-brand-100 text-brand-800',
  success: 'bg-emerald-50 text-emerald-600',
  warning: 'bg-amber-50 text-amber-600',
  error: 'bg-rose-50 text-rose-600',
  neutral: 'bg-gray-100 text-gray-600',
};

const SectionHead: React.FC<{ title: string; action?: string; onAction?: () => void }> = ({ title, action, onAction }) => (
  <div className="flex items-end justify-between mt-8 mb-3">
    <h2 className="text-lg font-semibold text-gray-900 m-0">{title}</h2>
    {action && <button onClick={onAction} className="text-sm font-medium text-accent inline-flex items-center gap-0.5">{action}<Icons.ChevronRight size={15} /></button>}
  </div>
);

export const NoticeRow: React.FC<{ n: Notice; unread: boolean; onClick: () => void }> = ({ n, unread, onClick }) => {
  const { t, language } = useLanguage();
  const Icon = Icons[n.icon];
  return (
    <button onClick={onClick} className="w-full flex items-start gap-3 px-4 py-3.5 text-left hover:bg-gray-50 active:bg-gray-100 transition-colors">
      <span className={`w-10 h-10 rounded-2xl flex items-center justify-center shrink-0 ${toneCls[n.tone]}`}><Icon size={19} /></span>
      <span className="min-w-0 flex-1">
        <span className="flex items-center gap-2">
          <span className={`text-[15px] truncate ${unread ? 'font-semibold text-gray-900' : 'font-medium text-gray-800'}`}>{n.title}</span>
        </span>
        <span className="block text-[13px] text-gray-500 line-clamp-2">{n.body}</span>
        <span className="block text-[12px] text-gray-400 mt-0.5">{timeAgo(n.at, new Date(), language)}</span>
      </span>
      {unread && <span className="w-2.5 h-2.5 rounded-full bg-brand-500 mt-2 shrink-0" aria-label={t('home.new')} />}
    </button>
  );
};

export const HomeView: React.FC<Props> = ({ user, isAdmin, requests, equipmentList, notices, isUnread, onNavigate, onOpenEquipment, onOpenSearch, onPrimaryAction, onOpenFavorites, adminDashboard }) => {
  const { ids: favIds } = useFavorites();
  const { t, locale } = useLanguage();
  const fmt = (d: string) => new Date(d).toLocaleString(locale, { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });
  const firstName = (user.name || '').split(' ')[0];
  const now = new Date();

  const mine = useMemo(() => requests.filter(r => r.userId === user.id), [requests, user.id]);
  const current = useMemo(() => {
    const list = (isAdmin ? [] : mine).filter(r => ['ACTIVE', 'APPROVED', 'SENT'].includes(getPhase(r)));
    const rank = { ACTIVE: 0, APPROVED: 1, SENT: 2 } as Record<string, number>;
    return list.sort((a, b) => rank[getPhase(a)] - rank[getPhase(b)] || +new Date(a.startDate) - +new Date(b.startDate))[0];
  }, [mine, isAdmin]);
  const favs = equipmentList.filter(e => favIds.includes(e.id));
  const popular = useMemo(() => {
    const counts: Record<string, number> = {};
    requests.forEach(r => { counts[r.equipmentId] = (counts[r.equipmentId] || 0) + 1; });
    return [...equipmentList].filter(e => e.isAvailable).sort((a, b) => (counts[b.id] || 0) - (counts[a.id] || 0)).slice(0, 8);
  }, [requests, equipmentList]);

  // ---- Admin "today" ----
  const pending = requests.filter(r => r.status === RequestStatus.PENDING && new Date(r.endDate) > now);
  const starts = requests.filter(r => r.status === RequestStatus.APPROVED && sameDay(new Date(r.startDate), now));
  const returns = requests.filter(r => r.status === RequestStatus.APPROVED && sameDay(new Date(r.endDate), now));
  const busyNow = new Set(requests.filter(r => getPhase(r) === 'ACTIVE').map(r => r.equipmentId)).size;
  const maint = equipmentList.filter(e => maintenanceDue(e).overdue).length;

  return (
    <div>
      {/* Greeting + search */}
      <header className="mb-5">
        <p className="text-sm text-gray-500 m-0">{now.toLocaleDateString(locale, { weekday: 'long', day: 'numeric', month: 'long' })}</p>
        <h1 className="text-[28px] sm:text-3xl font-bold tracking-tight text-gray-900 mt-0.5 mb-0">{t(greetingKey())}, {firstName}</h1>
      </header>
      <button onClick={onOpenSearch} className="w-full h-12 px-4 rounded-2xl bg-white border border-gray-200/80 shadow-card flex items-center gap-3 text-gray-400 text-[15px] hover:border-gray-300 transition-colors">
        <Icons.Search size={19} />
        {isAdmin ? t('home.search_admin') : t('home.search_partner')}
      </button>

      {isAdmin ? (
        <>
          {/* Today at a glance */}
          <SectionHead title={t('home.today')} />
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
            {[
              { id: 'pending', label: t('home.pending'), value: pending.length, icon: <Icons.Inbox size={20} />, tint: 'bg-brand-100 text-brand-800', go: 'my_requests', hot: pending.length > 0 },
              { id: 'starts', label: t('home.starts_today'), value: starts.length, icon: <Icons.Truck size={20} />, tint: 'bg-sky-50 text-sky-600', go: 'calendar' },
              { id: 'returns', label: t('home.returns_today'), value: returns.length, icon: <Icons.Clock size={20} />, tint: 'bg-violet-50 text-violet-600', go: 'calendar' },
              { id: 'maint', label: t('home.maint_due'), value: maint, icon: <Icons.Wrench size={20} />, tint: 'bg-rose-50 text-rose-600', go: 'admin_equipment' },
            ].map(k => (
              <button key={k.id} onClick={() => onNavigate(k.go)} className={`card-interactive p-4 text-left ${k.hot ? 'ring-2 ring-brand-400/70' : ''}`}>
                <span className="flex items-center justify-between">
                  <span className={`w-10 h-10 rounded-2xl flex items-center justify-center ${k.tint}`}>{k.icon}</span>
                  <Icons.ArrowUpRight size={16} className="text-gray-300" />
                </span>
                <span className="block text-3xl font-bold tabular mt-3 text-gray-900">{k.value}</span>
                <span className="block text-[13px] text-gray-500">{k.label}</span>
              </button>
            ))}
          </div>
          <div className="mt-3 card p-4 flex items-center gap-4">
            <div className="flex-1 min-w-0">
              <p className="text-sm text-gray-500 m-0">{t('home.fleet_load')}</p>
              <p className="text-lg font-semibold text-gray-900 m-0 tabular">{t('home.busy_of', { busy: busyNow, total: equipmentList.length })}</p>
            </div>
            <div className="w-40 h-2.5 rounded-full bg-gray-100 overflow-hidden">
              <div className="h-full rounded-full bg-brand-500" style={{ width: `${equipmentList.length ? (busyNow / equipmentList.length) * 100 : 0}%` }} />
            </div>
          </div>

          {notices.length > 0 && (
            <>
              <SectionHead title={t('home.attention')} action={t('ui.all')} onAction={() => onNavigate('notifications')} />
              <div className="card overflow-hidden divide-y divide-gray-100">
                {notices.slice(0, 4).map(n => <NoticeRow key={n.key} n={n} unread={isUnread(n.key)} onClick={() => onNavigate(n.target)} />)}
              </div>
            </>
          )}

          <SectionHead title={t('home.reports')} />
          {adminDashboard}
        </>
      ) : (
        <>
          {/* Current rental hero */}
          {current ? (
            <button onClick={() => onNavigate('my_requests')} className="mt-5 w-full text-left rounded-[28px] p-5 bg-gray-900 dark:bg-gradient-to-br dark:from-brand-600 dark:to-brand-800 text-white relative overflow-hidden active:scale-[0.99] transition-transform">
              <div className="absolute -top-16 -right-16 w-52 h-52 rounded-full bg-brand-500/40 blur-3xl" />
              <div className="relative">
                <span className="inline-flex items-center gap-1.5 h-7 px-2.5 rounded-full bg-white/10 text-xs font-semibold">
                  <span className={`w-1.5 h-1.5 rounded-full ${getPhase(current) === 'ACTIVE' ? 'bg-emerald-400 animate-pulse' : getPhase(current) === 'APPROVED' ? 'bg-brand-300' : 'bg-white/60'}`} />
                  {getPhase(current) === 'ACTIVE' ? t('home.ph_active') : getPhase(current) === 'APPROVED' ? t('home.ph_approved') : t('home.ph_review')}
                </span>
                <p className="text-xl font-semibold !text-white mt-3 mb-1 leading-snug">{current.equipmentName}</p>
                <p className="text-sm !text-white/70 m-0">{fmt(current.startDate)} — {fmt(current.endDate)}</p>
                <div className="flex items-center justify-between mt-4">
                  <span className="text-lg font-bold tabular">{current.totalPrice.toLocaleString('ru-RU')} <span className="text-brand-300">₸</span></span>
                  <span className="inline-flex items-center gap-1 text-sm font-medium text-white/80">{t('ui.details')} <Icons.ChevronRight size={16} /></span>
                </div>
              </div>
            </button>
          ) : (
            <div className="mt-5 rounded-[28px] p-5 bg-gradient-to-br from-brand-500 to-brand-700 text-white relative overflow-hidden">
              <div className="absolute -bottom-10 -right-6 opacity-15"><Icons.Truck size={150} strokeWidth={1.2} /></div>
              <p className="text-xl font-bold !text-white m-0 relative">{t('home.need_title')}</p>
              <p className="text-sm !text-white/75 mt-1 mb-4 relative max-w-[16rem]">{t('home.need_sub')}</p>
              <button onClick={onPrimaryAction} className="relative h-11 px-5 rounded-full bg-white text-brand-700 text-sm font-semibold inline-flex items-center gap-1.5">
                <Icons.Plus size={17} strokeWidth={2.2} /> {t('ui.rent')}
              </button>
            </div>
          )}

          {/* Categories */}
          <SectionHead title={t('home.categories')} action={t('home.full_catalog')} onAction={() => onNavigate('catalog')} />
          <div className="flex gap-2 overflow-x-auto no-scrollbar -mx-4 px-4 sm:mx-0 sm:px-0">
            {[
              { t: EquipmentType.HEAVY, label: t('home.cat_heavy') },
              { t: EquipmentType.LIGHT, label: t('home.cat_light') },
              { t: EquipmentType.CARS, label: t('home.cat_cars') },
              { t: EquipmentType.PARTNER, label: t('home.cat_partner') },
            ].map(c => {
              const n = equipmentList.filter(e => e.type === c.t).length;
              return (
                <button key={c.t} onClick={() => onNavigate('catalog')} className="shrink-0 h-11 pl-4 pr-3 rounded-full bg-white border border-gray-200/80 text-sm font-medium text-gray-800 inline-flex items-center gap-2 hover:border-gray-300">
                  {c.label}<span className="h-6 min-w-6 px-1.5 rounded-full bg-gray-100 text-xs text-gray-500 inline-flex items-center justify-center tabular">{n}</span>
                </button>
              );
            })}
          </div>

          {/* Favorites / popular rail */}
          <SectionHead title={favs.length ? t('home.favorites') : t('home.popular')} action={favs.length ? t('ui.all') : t('page.catalog')} onAction={() => (favs.length ? onOpenFavorites() : onNavigate('catalog'))} />
          <div className="flex gap-3 overflow-x-auto no-scrollbar snap-x snap-mandatory -mx-4 px-4 sm:mx-0 sm:px-0 pb-1">
            {(favs.length ? favs : popular).map(e => (
              <button key={e.id} onClick={() => onOpenEquipment(e)} className="snap-start shrink-0 w-[62%] sm:w-56 text-left card-interactive overflow-hidden !rounded-3xl">
                <div className="aspect-[4/3] bg-gray-100 relative">
                  {e.imageUrl && <img src={e.imageUrl} alt="" loading="lazy" className="w-full h-full object-cover" />}
                  {!e.isAvailable && <span className="absolute top-2 left-2 badge badge-neutral">{t('home.busy')}</span>}
                </div>
                <div className="p-3">
                  <p className="text-[14px] font-semibold text-gray-900 truncate m-0">{e.name}</p>
                  <p className="text-xs text-gray-500 m-0 mt-0.5 tabular">{e.pricePerHour.toLocaleString('ru-RU')} {t('ui.per_hour')}{e.city ? ` · ${e.city}` : ''}</p>
                </div>
              </button>
            ))}
          </div>

          {notices.length > 0 && (
            <>
              <SectionHead title={t('home.recent')} action={t('ui.all')} onAction={() => onNavigate('notifications')} />
              <div className="card overflow-hidden divide-y divide-gray-100">
                {notices.slice(0, 3).map(n => <NoticeRow key={n.key} n={n} unread={isUnread(n.key)} onClick={() => onNavigate(n.target)} />)}
              </div>
            </>
          )}

          <a href={SUPPORT_WHATSAPP_URL} target="_blank" rel="noopener noreferrer" className="mt-8 card-interactive p-4 flex items-center gap-3">
            <span className="w-11 h-11 rounded-2xl bg-emerald-50 text-emerald-600 dark:bg-emerald-400/10 dark:text-emerald-400 flex items-center justify-center shrink-0"><WhatsAppIcon size={21} /></span>
            <span className="flex-1 min-w-0">
              <span className="block text-[15px] font-semibold text-gray-900">{t('home.help_title')}</span>
              <span className="block text-xs text-gray-500">{t('home.help_sub')}</span>
            </span>
            <Icons.ChevronRight size={18} className="text-gray-300" />
          </a>
        </>
      )}
    </div>
  );
};
