import React, { useState } from 'react';
import { RentRequest, RequestStatus } from '../types';
import { RentalTimer } from '../components/RentalTimer';
import { Button } from '../components/Button';
import { useLanguage } from '../context/LanguageContext';

interface RequestsViewProps {
  requests: RentRequest[];
  userId: string;
  onEditRequest?: (request: RentRequest) => void;
  isAdmin?: boolean;
  onStatusChange?: (reqId: string, status: RequestStatus) => void;
}

export const RequestsView: React.FC<RequestsViewProps> = ({ 
  requests, 
  userId, 
  onEditRequest,
  isAdmin,
  onStatusChange
}) => {
  const { t, language } = useLanguage();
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
        return 'bg-green-500/10 text-green-500 dark:text-green-400 border-green-500/20';
      case RequestStatus.REJECTED:
        return 'bg-red-500/10 text-red-500 dark:text-red-400 border-red-500/20';
      default:
        return 'bg-brand-yellow/10 text-brand-yellow border-brand-yellow/20';
    }
  };

  const getStatusLabel = (status: RequestStatus) => {
    switch (status) {
      case RequestStatus.APPROVED: return t('requests.status_approved');
      case RequestStatus.REJECTED: return t('requests.status_rejected');
      default: return t('requests.status_pending');
    }
  }

  // Locale for date formatting
  const locale = language === 'en' ? 'en-US' : language === 'kz' ? 'kk-KZ' : 'ru-RU';

  return (
    <div className="pb-28 pt-8">
      <div className="mb-8 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h2 className="text-3xl sm:text-4xl font-black text-gray-900 dark:text-white mb-1">{isAdmin ? t('requests.title_admin') : t('requests.title_user')}</h2>
          <p className="text-gray-500 text-sm sm:text-base">{isAdmin ? t('requests.subtitle_admin') : t('requests.subtitle_user')}</p>
        </div>
        
        {/* Search Desktop */}
        <div className="flex items-center gap-3 w-full sm:w-auto">
            {/* View Toggle */}
            <div className="flex bg-white dark:bg-gray-800 p-1 rounded-xl border border-gray-200 dark:border-gray-700">
                <button 
                    onClick={() => setViewMode('GRID')}
                    className={`p-2 rounded-lg transition-all ${viewMode === 'GRID' ? 'bg-brand-yellow text-brand-dark shadow-sm' : 'text-gray-400 hover:text-gray-600 dark:hover:text-gray-300'}`}
                >
                    <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2H6a2 2 0 01-2-2V6zM14 6a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2h-2a2 2 0 01-2-2V6zM4 16a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2H6a2 2 0 01-2-2v-2zM14 16a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2h-2a2 2 0 01-2-2v-2z" /></svg>
                </button>
                <button 
                    onClick={() => setViewMode('LIST')}
                    className={`p-2 rounded-lg transition-all ${viewMode === 'LIST' ? 'bg-brand-yellow text-brand-dark shadow-sm' : 'text-gray-400 hover:text-gray-600 dark:hover:text-gray-300'}`}
                >
                    <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" /></svg>
                </button>
            </div>

            <div className="relative w-full sm:w-72">
              <div className="absolute inset-y-0 left-3 flex items-center pointer-events-none text-gray-400 dark:text-gray-600">
                <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" /></svg>
              </div>
              <input 
                type="text"
                placeholder={t('common.search')}
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full h-10 pl-10 pr-4 bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-xl text-sm text-gray-900 dark:text-white focus:outline-none focus:ring-1 focus:ring-brand-yellow/50 transition-all shadow-sm"
              />
            </div>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex gap-2 mb-8 overflow-x-auto pb-2 no-scrollbar">
        {tabs.map((tab) => (
          <button
            key={tab.id}
            onClick={() => setActiveTab(tab.id as 'ALL' | RequestStatus)}
            className={`
              flex items-center gap-3 px-6 py-3 rounded-2xl text-xs font-bold uppercase tracking-widest whitespace-nowrap transition-all border
              ${activeTab === tab.id
                ? 'bg-brand-yellow text-brand-dark border-brand-yellow shadow-xl shadow-brand-yellow/10'
                : 'bg-white dark:bg-gray-800 text-gray-500 dark:text-gray-500 border-gray-200 dark:border-gray-700 hover:text-gray-700 dark:hover:text-gray-300 shadow-sm dark:shadow-none'}
            `}
          >
            {tab.label}
            <span className={`px-2 py-0.5 rounded-lg text-[10px] min-w-[1.5rem] text-center ${
              activeTab === tab.id ? 'bg-black/10 text-brand-dark' : 'bg-gray-100 dark:bg-gray-700 text-gray-500'
            }`}>
              {getStatusCount(tab.id as 'ALL' | RequestStatus)}
            </span>
          </button>
        ))}
      </div>

      {/* List / Table for Desktop */}
      {viewMode === 'LIST' ? (
        <div className="bg-white dark:bg-gray-900/50 rounded-[2.5rem] border border-gray-200 dark:border-gray-800 overflow-hidden shadow-sm">
            <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                    <thead>
                        <tr className="bg-gray-50/50 dark:bg-gray-800/50 border-b border-gray-100 dark:border-gray-700">
                            <th className="p-6 text-[10px] font-black text-gray-400 uppercase tracking-widest">ID</th>
                            <th className="p-6 text-[10px] font-black text-gray-400 uppercase tracking-widest">Техника</th>
                            {isAdmin && <th className="p-6 text-[10px] font-black text-gray-400 uppercase tracking-widest">Клиент</th>}
                            <th className="p-6 text-[10px] font-black text-gray-400 uppercase tracking-widest">Период</th>
                            <th className="p-6 text-[10px] font-black text-gray-400 uppercase tracking-widest text-right">Сумма</th>
                            <th className="p-6 text-[10px] font-black text-gray-400 uppercase tracking-widest text-center">Статус</th>
                            <th className="p-6 text-[10px] font-black text-gray-400 uppercase tracking-widest text-right">Действия</th>
                        </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-100 dark:divide-gray-800">
                        {filteredRequests.length > 0 ? (
                            filteredRequests.map(req => (
                                <tr key={req.id} className="group hover:bg-gray-50 dark:hover:bg-gray-800/50 transition-colors">
                                    <td className="p-6 text-xs font-bold text-gray-500">#{req.id.slice(-6).toUpperCase()}</td>
                                    <td className="p-6">
                                        <div className="font-bold text-gray-900 dark:text-white">{req.equipmentName}</div>
                                    </td>
                                    {isAdmin && (
                                        <td className="p-6">
                                            <div className="flex items-center gap-3">
                                                <div className="w-8 h-8 rounded-full bg-brand-yellow text-brand-dark flex items-center justify-center font-black text-xs shadow-sm flex-shrink-0">
                                                    {req.userName ? req.userName[0] : 'U'}
                                                </div>
                                                <div>
                                                    <div className="text-sm font-bold text-gray-900 dark:text-white">{req.userName || 'Неизвестный'}</div>
                                                    <div className="text-[10px] text-gray-500">{req.userPhone}</div>
                                                </div>
                                            </div>
                                        </td>
                                    )}
                                    <td className="p-6">
                                        <div className="text-xs font-medium text-gray-600 dark:text-gray-300">
                                            {new Date(req.startDate).toLocaleDateString(locale)} — {new Date(req.endDate).toLocaleDateString(locale)}
                                        </div>
                                        <div className="text-[10px] text-gray-400 mt-1">{req.rentDetails}</div>
                                    </td>
                                    <td className="p-6 text-right">
                                        <span className="font-black text-brand-yellow">{req.totalPrice.toLocaleString()} ₸</span>
                                    </td>
                                    <td className="p-6 text-center">
                                        <span className={`inline-flex px-3 py-1 rounded-full text-[10px] font-black uppercase tracking-widest border ${getStatusStyles(req.status)}`}>
                                            {getStatusLabel(req.status)}
                                        </span>
                                    </td>
                                    <td className="p-6 text-right">
                                        <div className="flex justify-end items-center gap-2">
                                            {/* Admin Actions */}
                                            {isAdmin && req.status === RequestStatus.PENDING && onStatusChange ? (
                                                <>
                                                    <button onClick={() => onStatusChange(req.id, RequestStatus.REJECTED)} className="p-2 text-red-500 hover:bg-red-50 rounded-lg transition-colors" title={t('requests.reject')}>
                                                        <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" /></svg>
                                                    </button>
                                                    <button onClick={() => onStatusChange(req.id, RequestStatus.APPROVED)} className="p-2 text-green-500 hover:bg-green-50 rounded-lg transition-colors" title={t('requests.approve')}>
                                                        <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" /></svg>
                                                    </button>
                                                </>
                                            ) : (
                                                /* Edit Button for Partner/Admin */
                                                req.status === RequestStatus.PENDING && onEditRequest && !isAdmin && (
                                                    <button 
                                                        onClick={() => onEditRequest(req)}
                                                        className="text-[10px] font-black uppercase tracking-widest text-brand-yellow bg-brand-yellow/10 px-3 py-1.5 rounded-lg hover:bg-brand-yellow hover:text-brand-dark transition-all"
                                                    >
                                                        {t('requests.edit')}
                                                    </button>
                                                )
                                            )}
                                        </div>
                                    </td>
                                </tr>
                            ))
                        ) : (
                            <tr>
                                <td colSpan={isAdmin ? 7 : 6} className="p-12 text-center text-gray-500 font-medium">
                                    {t('requests.empty')}
                                </td>
                            </tr>
                        )}
                    </tbody>
                </table>
            </div>
        </div>
      ) : (
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {filteredRequests.length > 0 ? (
          filteredRequests.map(req => (
            <div 
              key={req.id} 
              className="group bg-white dark:bg-gray-900/50 p-6 rounded-[2.5rem] border border-gray-200 dark:border-gray-800 hover:border-brand-yellow/50 dark:hover:border-gray-700 transition-all active:scale-[0.99] flex flex-col justify-between shadow-sm dark:shadow-none"
            >
              <div>
                <div className="flex justify-between items-start mb-4">
                  <span className="text-[10px] font-black text-gray-400 dark:text-gray-600 uppercase tracking-widest">ID #{req.id.slice(-6).toUpperCase()}</span>
                  <span className={`px-3 py-1 rounded-full text-[10px] font-black uppercase tracking-widest border ${getStatusStyles(req.status)}`}>
                    {getStatusLabel(req.status)}
                  </span>
                </div>
                <h3 className="font-black text-xl text-gray-900 dark:text-white mb-4 group-hover:text-brand-yellow transition-colors leading-tight">{req.equipmentName}</h3>
                
                {/* User info for Admin */}
                {isAdmin && (
                    <div className="flex flex-col gap-2 mb-4 text-xs text-gray-500 bg-gray-50 dark:bg-gray-800 p-3 rounded-2xl border border-gray-100 dark:border-gray-700">
                        <div className="flex items-center gap-2">
                            <div className="w-8 h-8 rounded-full bg-brand-yellow text-brand-dark flex items-center justify-center font-black text-xs shadow-sm">
                                {req.userName ? req.userName[0] : 'U'}
                            </div>
                            <div>
                                <div className="font-bold text-gray-900 dark:text-white">{req.userName || 'Неизвестный'}</div>
                                {(req.userCompany || req.userJobTitle) && (
                                    <div className="text-[10px] font-bold text-gray-400 uppercase tracking-wide">
                                        {[req.userJobTitle, req.userCompany].filter(Boolean).join(' • ')}
                                    </div>
                                )}
                            </div>
                        </div>
                        {req.userPhone && (
                            <div className="pl-10 text-gray-500 dark:text-gray-400 font-medium flex items-center gap-1">
                                <span>📞</span> {req.userPhone}
                            </div>
                        )}
                    </div>
                )}

                <div className="space-y-3 mb-6">
                  <div className="flex justify-between items-center text-sm">
                    <span className="text-gray-500 font-medium">Период:</span>
                    <span className="text-gray-700 dark:text-gray-300 font-bold">{req.rentDetails}</span>
                  </div>
                  <div className="flex justify-between items-center text-sm">
                    <span className="text-gray-500 font-medium">{t('requests.total')}:</span>
                    <span className="text-brand-yellow font-black">{req.totalPrice.toLocaleString()} ₸</span>
                  </div>
                </div>
              </div>
              
              {/* Таймер аренды для одобренных заявок */}
              <RentalTimer 
                startDate={req.startDate} 
                endDate={req.endDate} 
                status={req.status} 
              />

              {/* Actions for Admin */}
              {isAdmin && req.status === RequestStatus.PENDING && onStatusChange && (
                  <div className="grid grid-cols-2 gap-3 mt-4 border-t border-gray-100 dark:border-gray-800 pt-4">
                    <Button variant="danger" onClick={() => onStatusChange(req.id, RequestStatus.REJECTED)} className="text-xs py-2 h-10">
                        {t('requests.reject')}
                    </Button>
                    <Button variant="primary" onClick={() => onStatusChange(req.id, RequestStatus.APPROVED)} className="text-xs py-2 h-10 shadow-none">
                        {t('requests.approve')}
                    </Button>
                  </div>
              )}

              {/* Edit button for Partner (or Admin if needed) */}
              <div className="flex items-center justify-between mt-4 pt-4 border-t border-gray-100 dark:border-gray-800">
                <div className="text-[11px] text-gray-400 dark:text-gray-500 font-bold uppercase tracking-tighter">
                  {new Date(req.startDate).toLocaleDateString(locale)} — {new Date(req.endDate).toLocaleDateString(locale)}
                </div>
                
                {req.status === RequestStatus.PENDING && onEditRequest && !isAdmin && (
                    <button 
                        onClick={() => onEditRequest(req)}
                        className="flex items-center gap-1.5 text-[10px] font-black uppercase tracking-widest text-brand-yellow bg-brand-yellow/10 px-4 py-2 rounded-xl hover:bg-brand-yellow hover:text-brand-dark transition-all"
                    >
                        <svg xmlns="http://www.w3.org/2000/svg" className="w-3.5 h-3.5" viewBox="0 0 20 20" fill="currentColor">
                        <path d="M13.586 3.586a2 2 0 112.828 2.828l-.793.793-2.828-2.828.793-.793zM11.379 5.793L3 14.172V17h2.828l8.38-8.379-2.83-2.828z" />
                        </svg>
                        {t('requests.edit')}
                    </button>
                )}
              </div>
            </div>
          ))
        ) : (
          <div className="col-span-full flex flex-col items-center justify-center py-32 text-gray-700 bg-white dark:bg-gray-900/30 rounded-[3rem] border border-dashed border-gray-200 dark:border-gray-800">
            <div className="text-7xl mb-6 opacity-20">📭</div>
            <h3 className="text-gray-500 font-black uppercase tracking-widest text-sm">{t('requests.empty')}</h3>
          </div>
        )}
      </div>
      )}
    </div>
  );
};