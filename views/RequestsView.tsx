import React, { useState } from 'react';
import { RentRequest, RequestStatus } from '../types';
import { RentalTimer } from '../components/RentalTimer';
import { Button } from '../components/Button';
import { useLanguage } from '../context/LanguageContext';
import { Icons } from '../components/Icons';
import { Avatar } from '../components/Avatar';
import { StatusTimeline } from '../components/StatusTimeline';
import { findConflicts, getPhase } from '../lib/rental';
import { SUPPORT_WHATSAPP_URL } from '../components/navItems';
import { WhatsAppIcon } from '../components/Icons';

interface RequestsViewProps {
  requests: RentRequest[];
  userId: string;
  onEditRequest?: (request: RentRequest) => void;
  isAdmin?: boolean;
  onStatusChange?: (reqId: string, status: RequestStatus) => void;
  /** Open the booking form again for the same machine */
  onRepeat?: (request: RentRequest) => void;
}

export const RequestsView: React.FC<RequestsViewProps> = ({ 
  requests, 
  userId, 
  onEditRequest,
  isAdmin,
  onStatusChange,
  onRepeat
}) => {
  // Compact list: each rental opens on tap
  // Admins see requests that wait for a decision already open, with the buttons at hand
  const [expanded, setExpanded] = useState<string[]>(() => (isAdmin ? requests.filter(r => r.status === RequestStatus.PENDING).map(r => r.id) : []));
  const toggle = (id: string) => setExpanded(x => (x.includes(id) ? x.filter(i => i !== id) : [...x, id]));
  const { t, language, locale } = useLanguage();
  const [activeTab, setActiveTab] = useState<'ALL' | RequestStatus>('ALL');
  const [searchQuery, setSearchQuery] = useState('');
  const [viewMode, setViewMode] = useState<'GRID' | 'LIST'>('GRID');

  // Admin sees all requests, Partner sees only theirs
  const visibleRequests = isAdmin ? requests : requests.filter(r => r.userId === userId);

  const filteredRequests = visibleRequests.filter(req => {
    const matchesTab = activeTab === 'ALL' || req.status === activeTab;
    const matchesSearch = 
      req.equipmentName.toLowerCase().includes(searchQuery.toLowerCase()) ||
      (isAdmin && req.userName.toLowerCase().includes(searchQuery.toLowerCase())); // Search by username too for admins
    return matchesTab && matchesSearch;
  });

  const getStatusCount = (status: 'ALL' | RequestStatus) => {
    if (status === 'ALL') return visibleRequests.length;
    return visibleRequests.filter(r => r.status === status).length;
  };

  const tabs = [
    { id: 'ALL', label: t('common.all') },
    { id: RequestStatus.PENDING, label: t('requests.status_pending') },
    { id: RequestStatus.APPROVED, label: t('requests.status_approved') },
    { id: RequestStatus.REJECTED, label: t('requests.status_rejected') },
  ];

  const getStatusStyles = (status: RequestStatus) => {
    switch (status) {
      case RequestStatus.APPROVED:
        return 'badge-success';
      case RequestStatus.REJECTED:
        return 'badge-error';
      default:
        return 'badge-warning';
    }
  };

  const getStatusLabel = (status: RequestStatus) => {
    switch (status) {
      case RequestStatus.APPROVED: return t('requests.status_approved');
      case RequestStatus.REJECTED: return t('requests.status_rejected');
      default: return t('requests.status_pending');
    }
  }

  const pending = isAdmin
    ? requests.filter(r => r.status === RequestStatus.PENDING).sort((a, b) => +new Date(a.startDate) - +new Date(b.startDate))
    : [];


  const fmtDate = (iso: string) => new Date(iso).toLocaleDateString(locale, { day: 'numeric', month: 'short' });
  const fmtTime = (iso: string) => new Date(iso).toLocaleTimeString(locale, { hour: '2-digit', minute: '2-digit' });
  const fmtPeriod = (req: RentRequest) => {
    const sameDay = new Date(req.startDate).toDateString() === new Date(req.endDate).toDateString();
    return sameDay
      ? `${fmtDate(req.startDate)}, ${fmtTime(req.startDate)}–${fmtTime(req.endDate)}`
      : `${fmtDate(req.startDate)} — ${fmtDate(req.endDate)}`;
  };
  const shortId = (id: string) => `#${id.slice(-6).toUpperCase()}`;
  const money = (n: number) => `${n.toLocaleString('ru-RU')} ₸`;

  const ClientInfo = ({ req, compact = false }: { req: RentRequest; compact?: boolean }) => (
    <div className="flex items-center gap-3 min-w-0">
      <Avatar user={{ name: req.userName || '?' }} size={compact ? 32 : 36} />
      <div className="min-w-0">
        <div className="text-sm font-medium text-gray-900 dark:text-gray-100 truncate">{req.userName || t('ui.unknown')}</div>
        {(req.userCompany || req.userPhone) && (
          <div className="text-xs text-gray-500 dark:text-gray-400 truncate">
            {[req.userCompany, req.userPhone].filter(Boolean).join(' · ')}
          </div>
        )}
      </div>
    </div>
  );

  return (
    <div>
      <header className="page-header">
        <div>
          <h1 className="page-title">{isAdmin ? t('requests.title_admin') : t('requests.title_user')}</h1>
          <p className="page-subtitle">{isAdmin ? t('requests.subtitle_admin') : t('requests.subtitle_user')}</p>
        </div>

        <div className="flex items-center gap-2 w-full sm:w-auto">
          <div className="relative flex-1 sm:w-72">
            <Icons.Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 pointer-events-none" />
            <input
              type="search"
              placeholder={t('common.search')}
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="field h-10 pl-9 text-sm"
              aria-label={t('common.search')}
            />
          </div>
          <div className="segmented hidden sm:inline-flex" role="group" aria-label="View">
            <button onClick={() => setViewMode('GRID')} aria-pressed={viewMode === 'GRID'} aria-label="Cards" className={`segmented-item ${viewMode === 'GRID' ? 'segmented-item-active' : ''}`}><Icons.Grid size={16} /></button>
            <button onClick={() => setViewMode('LIST')} aria-pressed={viewMode === 'LIST'} aria-label="Table" className={`segmented-item ${viewMode === 'LIST' ? 'segmented-item-active' : ''}`}><Icons.List size={16} /></button>
          </div>
        </div>
      </header>

      {/* Status filter */}
      <div className="flex gap-2 overflow-x-auto no-scrollbar -mx-4 px-4 sm:mx-0 sm:px-0 pb-1 mb-6" role="tablist">
        {tabs.map((tab) => {
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              role="tab"
              aria-selected={active}
              onClick={() => setActiveTab(tab.id as 'ALL' | RequestStatus)}
              className={`chip ${active ? 'chip-active' : 'chip-idle'}`}
            >
              {tab.label}
              <span className={`text-xs tabular ${active ? 'opacity-70' : 'text-gray-400'}`}>{getStatusCount(tab.id as 'ALL' | RequestStatus)}</span>
            </button>
          );
        })}
      </div>

      {/* Admin inbox: everything waiting for a decision, oldest first */}
      {isAdmin && onStatusChange && activeTab === 'ALL' && !searchQuery && pending.length > 0 && (
        <section className="mb-8" aria-labelledby="inbox-title">
          <div className="flex items-center gap-2 mb-3">
            <span className="w-2 h-2 rounded-full bg-warning animate-pulse" />
            <h2 id="inbox-title" className="text-base font-semibold m-0">{t('reqs.awaiting')}</h2>
            <span className="badge badge-warning">{pending.length}</span>
          </div>
          <div className="card divide-y divide-gray-100 dark:divide-white/[0.06] overflow-hidden">
            {pending.map(req => {
              const conflicts = findConflicts(req, requests);
              return (
                <div key={req.id} className="p-3.5 sm:p-4 flex flex-col sm:flex-row sm:items-center gap-3">
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 text-xs text-gray-500 mb-0.5">
                      <span className="tabular">{shortId(req.id)}</span>
                      <span>·</span>
                      <span className="truncate">{req.userCompany || req.userName}</span>
                    </div>
                    <div className="font-semibold text-gray-900 dark:text-gray-100 truncate">{req.equipmentName}</div>
                    <div className="text-sm text-gray-500 dark:text-gray-400">{fmtPeriod(req)} · <span className="font-medium text-gray-900 dark:text-gray-100 tabular">{money(req.totalPrice)}</span></div>
                    {req.workSite && <div className="text-xs text-gray-500 dark:text-gray-400 mt-0.5 flex items-start gap-1"><Icons.Pin size={12} className="mt-0.5 shrink-0" /><span>{req.workSite}</span></div>}
                    {conflicts.length > 0 && (
                      <div className="mt-1.5 inline-flex items-center gap-1.5 text-xs font-medium text-error-dark dark:text-red-300 bg-error/10 rounded-lg px-2 py-1">
                        <Icons.Alert size={13} /> {t('reqs.conflict', { period: fmtPeriod(conflicts[0]) })}
                      </div>
                    )}
                  </div>
                  <div className="flex gap-2 shrink-0">
                    {req.userPhone && (
                      <a href={`https://wa.me/${req.userPhone.replace(/[^\d]/g, '')}`} target="_blank" rel="noopener noreferrer" aria-label="WhatsApp" className="w-10 h-10 rounded-xl flex items-center justify-center bg-[#25D366]/15 text-[#1DA851] dark:text-[#4ADE80]"><WhatsAppIcon size={18} /></a>
                    )}
                    <Button variant="secondary" size="sm" className="h-10 flex-1 sm:flex-none" onClick={() => onStatusChange(req.id, RequestStatus.REJECTED)} leftIcon={<Icons.X size={16} />}>{t('requests.reject')}</Button>
                    <Button variant="primary" size="sm" className="h-10 flex-1 sm:flex-none" disabled={conflicts.length > 0} title={conflicts.length > 0 ? t('reqs.resolve_first') : undefined} onClick={() => onStatusChange(req.id, RequestStatus.APPROVED)} leftIcon={<Icons.Check size={16} />}>{t('requests.approve')}</Button>
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      )}

      {filteredRequests.length === 0 ? (
        <div className="empty-state">
          <span className="w-12 h-12 rounded-2xl bg-gray-100 dark:bg-surface text-gray-400 flex items-center justify-center mb-4"><Icons.Inbox size={24} /></span>
          <h3 className="text-base font-semibold mb-1">{t('requests.empty')}</h3>
          <p className="text-sm text-gray-500 max-w-xs m-0">{searchQuery || activeTab !== 'ALL' ? t('reqs.try_filter') : t('reqs.empty_hint')}</p>
        </div>
      ) : viewMode === 'LIST' ? (
        <div className="card overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-gray-200/80 dark:border-white/[0.07] text-xs text-gray-500 dark:text-gray-400">
                  <th className="px-5 py-3 font-medium">ID</th>
                  <th className="px-5 py-3 font-medium">{t('reqs.col_equipment')}</th>
                  {isAdmin && <th className="px-5 py-3 font-medium">{t('reqs.col_client')}</th>}
                  <th className="px-5 py-3 font-medium">{t('reqs.col_period')}</th>
                  <th className="px-5 py-3 font-medium text-right">{t('requests.total')}</th>
                  <th className="px-5 py-3 font-medium">{t('reqs.col_status')}</th>
                  <th className="px-5 py-3 font-medium text-right"><span className="sr-only">{t('reqs.col_actions')}</span></th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100 dark:divide-white/[0.06]">
                {filteredRequests.map(req => (
                  <tr key={req.id} className="hover:bg-gray-50 dark:hover:bg-white/[0.05] transition-colors">
                    <td className="px-5 py-3.5 text-xs text-gray-500 tabular whitespace-nowrap">{shortId(req.id)}</td>
                    <td className="px-5 py-3.5 font-medium text-gray-900 dark:text-gray-100">{req.equipmentName}</td>
                    {isAdmin && <td className="px-5 py-3.5"><ClientInfo req={req} compact /></td>}
                    <td className="px-5 py-3.5 whitespace-nowrap">
                      <div className="text-gray-700 dark:text-gray-300">{fmtPeriod(req)}</div>
                      <div className="text-xs text-gray-500 mt-0.5">{req.rentDetails}</div>
                      {req.workSite && <div className="text-xs text-gray-500 mt-0.5 max-w-[240px] whitespace-normal flex items-start gap-1"><Icons.Pin size={12} className="mt-0.5 shrink-0" /><span>{req.workSite}</span></div>}
                    </td>
                    <td className="px-5 py-3.5 text-right font-semibold text-gray-900 dark:text-gray-100 tabular whitespace-nowrap">{money(req.totalPrice)}</td>
                    <td className="px-5 py-3.5"><span className={`badge ${getStatusStyles(req.status)}`}>{getStatusLabel(req.status)}</span></td>
                    <td className="px-5 py-3.5">
                      <div className="flex justify-end items-center gap-1">
                        {isAdmin && req.status === RequestStatus.PENDING && onStatusChange ? (
                          <>
                            <button onClick={() => onStatusChange(req.id, RequestStatus.REJECTED)} className="w-8 h-8 rounded-lg flex items-center justify-center text-gray-400 hover:text-error hover:bg-error/10 transition-colors" title={t('requests.reject')} aria-label={t('requests.reject')}>
                              <Icons.X size={16} />
                            </button>
                            <button onClick={() => onStatusChange(req.id, RequestStatus.APPROVED)} className="w-8 h-8 rounded-lg flex items-center justify-center text-gray-400 hover:text-success hover:bg-success/10 transition-colors" title={t('requests.approve')} aria-label={t('requests.approve')}>
                              <Icons.Check size={16} />
                            </button>
                          </>
                        ) : (
                          req.status === RequestStatus.PENDING && onEditRequest && !isAdmin && (
                            <Button size="sm" variant="ghost" leftIcon={<Icons.Edit size={14} />} onClick={() => onEditRequest(req)}>
                              {t('requests.edit')}
                            </Button>
                          )
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      ) : (
        <div className="card overflow-hidden divide-y divide-gray-100 dark:divide-white/[0.06]">
          {filteredRequests.map(req => {
            const open = expanded.includes(req.id);
            const phase = getPhase(req);
            const dot = phase === 'ACTIVE' ? 'bg-emerald-500 animate-pulse' : phase === 'APPROVED' ? 'bg-brand-500' : phase === 'SENT' ? 'bg-warning' : phase === 'REJECTED' ? 'bg-error' : 'bg-gray-300';
            return (
            <article key={req.id} className={`transition-colors ${open ? 'bg-gray-50/60 dark:bg-white/[0.02]' : ''}`}>
              {/* Compact row: tap to expand */}
              <button
                onClick={() => toggle(req.id)}
                aria-expanded={open}
                className="w-full flex items-center gap-3 px-4 py-3.5 text-left hover:bg-gray-50 dark:hover:bg-white/[0.03] active:bg-gray-100"
              >
                <span className={`w-2.5 h-2.5 rounded-full shrink-0 ${dot}`} aria-hidden="true" />
                <span className="min-w-0 flex-1">
                  <h3 className="text-[15px] font-semibold leading-snug m-0 truncate">{req.equipmentName}</h3>
                  <span className="block text-[13px] text-gray-500 dark:text-gray-400 truncate">
                    {isAdmin ? `${req.userCompany || req.userName} · ` : ''}{fmtPeriod(req)}
                  </span>
                </span>
                <span className="text-right shrink-0">
                  <span className="block text-[15px] font-semibold text-gray-900 dark:text-gray-100 tabular">{money(req.totalPrice)}</span>
                  <span className={`badge ${getStatusStyles(req.status)} !text-[11px] !px-1.5 !py-0`}>{getStatusLabel(req.status)}</span>
                </span>
                <Icons.ChevronDown size={18} className={`text-gray-400 shrink-0 transition-transform duration-200 ${open ? 'rotate-180' : ''}`} />
              </button>

              {open && (
              <div className="px-4 pb-4 -mt-1 animate-fade-in">
              <div className="text-xs text-gray-500 dark:text-gray-400 tabular">{shortId(req.id)}</div>

              {isAdmin && (
                <div className="mt-4 p-3 rounded-2xl bg-gray-50 dark:bg-white/[0.03]">
                  <ClientInfo req={req} />
                </div>
              )}

              <dl className="mt-3 grid grid-cols-2 gap-3 text-sm">
                <div>
                  <dt className="text-xs text-gray-500 dark:text-gray-400 mb-0.5">{t('reqs.col_period')}</dt>
                  <dd className="font-medium text-gray-900 dark:text-gray-100">{fmtPeriod(req)}</dd>
                  <dd className="text-xs text-gray-500">{req.rentDetails}</dd>
                </div>
                {req.workSite && (
                  <div className="col-span-2">
                    <dt className="text-xs text-gray-500 dark:text-gray-400 mb-0.5">{t('rent.site')}</dt>
                    <dd className="text-sm text-gray-900 dark:text-gray-100 flex items-start gap-1.5"><Icons.Pin size={14} className="mt-0.5 shrink-0 text-gray-400" />{req.workSite}</dd>
                  </div>
                )}
                <div className="text-right">
                  <dt className="text-xs text-gray-500 dark:text-gray-400 mb-0.5">{t('requests.total')}</dt>
                  <dd className="text-lg font-bold text-gray-900 dark:text-gray-100 tabular leading-tight">{money(req.totalPrice)}</dd>
                </div>
              </dl>

              {!isAdmin && <StatusTimeline request={req} />}
              <RentalTimer startDate={req.startDate} endDate={req.endDate} status={req.status} />

              {isAdmin && req.status === RequestStatus.PENDING && onStatusChange && (
                <div className="grid grid-cols-2 gap-2 mt-5">
                  <Button variant="secondary" size="sm" onClick={() => onStatusChange(req.id, RequestStatus.REJECTED)} leftIcon={<Icons.X size={16} />}>
                    {t('requests.reject')}
                  </Button>
                  <Button variant="primary" size="sm" onClick={() => onStatusChange(req.id, RequestStatus.APPROVED)} leftIcon={<Icons.Check size={16} />}>
                    {t('requests.approve')}
                  </Button>
                </div>
              )}

              {!isAdmin && (
                <div className="mt-5 flex gap-2">
                  <a
                    href={`${SUPPORT_WHATSAPP_URL}?text=${encodeURIComponent(t('ui.wa_request', { id: shortId(req.id), name: req.equipmentName }))}`}
                    target="_blank" rel="noopener noreferrer"
                    aria-label={t('x.contact')} title={t('x.contact')}
                    className="w-9 h-9 shrink-0 rounded-xl flex items-center justify-center bg-[#25D366]/15 text-[#1DA851] dark:text-[#4ADE80]"
                  ><WhatsAppIcon size={17} /></a>
                  {req.status === RequestStatus.PENDING && onEditRequest ? (
                    <Button variant="secondary" size="sm" fullWidth onClick={() => onEditRequest(req)} leftIcon={<Icons.Edit size={14} />}>
                      {t('requests.edit')}
                    </Button>
                  ) : onRepeat && (getPhase(req) === 'DONE' || getPhase(req) === 'REJECTED') ? (
                    <Button variant="secondary" size="sm" fullWidth onClick={() => onRepeat(req)} leftIcon={<Icons.Repeat size={14} />}>
                      {t('x.repeat')}
                    </Button>
                  ) : null}
                </div>
              )}
              </div>
              )}
            </article>
            );
          })}
        </div>
      )}
    </div>
  );
};
