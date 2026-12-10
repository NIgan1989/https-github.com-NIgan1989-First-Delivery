import React, { useEffect, useState } from 'react';
import { Notice } from '../lib/notifications';
import { NoticeRow } from './HomeView';
import { Icons } from '../components/Icons';
import { useLanguage } from '../context/LanguageContext';

interface Props {
  items: Notice[];
  isUnread: (key: string) => boolean;
  unread: number;
  markAllRead: () => void;
  onNavigate: (view: string) => void;
}

/** Inbox: events about my rentals (partner) or things to act on (admin). */
export const NotificationsView: React.FC<Props> = ({ items, isUnread, unread, markAllRead, onNavigate }) => {
  const { t } = useLanguage();
  const [filter, setFilter] = useState<'ALL' | 'UNREAD'>('ALL');
  // Snapshot what was unread when the screen opened, then mark everything read after a moment
  const [freshKeys] = useState(() => new Set(items.filter(n => isUnread(n.key)).map(n => n.key)));
  useEffect(() => { const t = setTimeout(markAllRead, 1500); return () => clearTimeout(t); }, []);

  const shown = filter === 'UNREAD' ? items.filter(n => freshKeys.has(n.key)) : items;
  const action = shown.filter(n => n.group === 'action');
  const recent = shown.filter(n => n.group === 'recent');

  return (
    <div className="max-w-2xl mx-auto">
      <header className="page-header !mb-4">
        <div>
          <h1 className="page-title">{t('page.notifications')}</h1>
          <p className="page-subtitle">{unread ? t('notif.n_new', { n: unread }) : t('notif.all_read')}</p>
        </div>
      </header>
      <div className="flex items-center justify-between gap-3 mb-4">
        <div className="segmented" role="tablist">
          {([['ALL', t('ui.all')], ['UNREAD', t('notif.unread')]] as const).map(([id, label]) => (
            <button key={id} role="tab" aria-selected={filter === id} onClick={() => setFilter(id)} className={`segmented-item ${filter === id ? 'segmented-item-active' : ''}`}>
              {label}{id === 'UNREAD' && freshKeys.size > 0 && <span className="ml-1 text-xs text-gray-400 tabular">{freshKeys.size}</span>}
            </button>
          ))}
        </div>
        {unread > 0 && <button onClick={markAllRead} className="text-sm font-medium text-accent">{t('notif.read_all')}</button>}
      </div>

      {shown.length === 0 ? (
        <div className="empty-state !py-16">
          <span className="w-14 h-14 rounded-2xl bg-gray-100 text-gray-400 flex items-center justify-center mb-3"><Icons.Bell size={26} /></span>
          <p className="font-semibold text-gray-900 m-0">{t('notif.quiet')}</p>
          <p className="text-sm text-gray-500 mt-1 m-0">{t('notif.quiet_sub')}</p>
        </div>
      ) : (
        <>
          {action.length > 0 && (
            <section className="mb-5">
              <h2 className="text-[13px] font-semibold uppercase tracking-wide text-gray-400 mb-2 px-1">{t('notif.important')}</h2>
              <div className="card overflow-hidden divide-y divide-gray-100">
                {action.map(n => <NoticeRow key={n.key} n={n} unread={freshKeys.has(n.key)} onClick={() => onNavigate(n.target)} />)}
              </div>
            </section>
          )}
          {recent.length > 0 && (
            <section>
              <h2 className="text-[13px] font-semibold uppercase tracking-wide text-gray-400 mb-2 px-1">{t('notif.other')}</h2>
              <div className="card overflow-hidden divide-y divide-gray-100">
                {recent.map(n => <NoticeRow key={n.key} n={n} unread={freshKeys.has(n.key)} onClick={() => onNavigate(n.target)} />)}
              </div>
            </section>
          )}
        </>
      )}
    </div>
  );
};
