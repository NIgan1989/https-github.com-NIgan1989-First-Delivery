
import React, { useState } from 'react';
import { Button } from '../components/Button';
import { RentRequest, RequestStatus } from '../types';
import { RentalTimer } from '../components/RentalTimer';

interface AdminDashboardViewProps {
  requests: RentRequest[];
  onStatusChange: (reqId: string, status: RequestStatus) => void;
}

export const AdminDashboardView: React.FC<AdminDashboardViewProps> = ({ requests, onStatusChange }) => {
  const [filter, setFilter] = useState<'ALL' | RequestStatus>('ALL');
  const [searchQuery, setSearchQuery] = useState('');

  const filteredRequests = requests.filter(req => {
    const matchesFilter = filter === 'ALL' || req.status === filter;
    const matchesSearch = 
      req.equipmentName.toLowerCase().includes(searchQuery.toLowerCase()) || 
      req.userName.toLowerCase().includes(searchQuery.toLowerCase());
    return matchesFilter && matchesSearch;
  });

  const getCount = (status: 'ALL' | RequestStatus) => {
    if (status === 'ALL') return requests.length;
    return requests.filter(r => r.status === status).length;
  };

  const tabs = [
    { id: 'ALL', label: 'Все' },
    { id: RequestStatus.PENDING, label: 'Новые' },
    { id: RequestStatus.APPROVED, label: 'Одобрено' },
    { id: RequestStatus.REJECTED, label: 'Отклонено' },
  ];

  return (
    <div className="pb-28 pt-6 px-4">
      <h2 className="text-3xl font-black text-gray-900 dark:text-white mb-6">Входящие заявки</h2>

      {/* Search Bar */}
      <div className="relative mb-6">
        <div className="absolute inset-y-0 left-3 flex items-center pointer-events-none text-gray-400 dark:text-gray-500">
          <svg xmlns="http://www.w3.org/2000/svg" className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
          </svg>
        </div>
        <input 
          type="text"
          placeholder="Поиск по технике или заказчику..."
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          className="w-full pl-10 pr-4 py-3 bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-2xl text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-brand-yellow/50 focus:border-brand-yellow transition-all shadow-sm placeholder-gray-400 dark:placeholder-gray-500"
        />
      </div>

      {/* Filter Tabs */}
      <div className="flex gap-2 mb-6 overflow-x-auto pb-2 no-scrollbar">
        {tabs.map((tab) => (
          <button
            key={tab.id}
            onClick={() => setFilter(tab.id as 'ALL' | RequestStatus)}
            className={`
              flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-bold uppercase tracking-wider whitespace-nowrap transition-all border
              ${filter === tab.id
                ? 'bg-brand-yellow text-brand-dark border-brand-yellow shadow-lg shadow-brand-yellow/20'
                : 'bg-white dark:bg-gray-800 text-gray-500 dark:text-gray-400 border-gray-200 dark:border-gray-700 hover:bg-gray-100 dark:hover:bg-gray-700 hover:text-gray-900 dark:hover:text-gray-200 shadow-sm dark:shadow-none'}
            `}
          >
            {tab.label}
            <span className={`px-1.5 py-0.5 rounded-md text-[10px] min-w-[1.2rem] text-center ${
              filter === tab.id ? 'bg-black/10' : 'bg-gray-100 dark:bg-gray-700 text-gray-500 border border-gray-200 dark:border-gray-600'
            }`}>
              {getCount(tab.id as 'ALL' | RequestStatus)}
            </span>
          </button>
        ))}
      </div>

      <div className="space-y-4">
        {filteredRequests.length === 0 ? (
          <div className="text-center py-12">
            <div className="text-4xl mb-3 opacity-30">📂</div>
            <p className="text-gray-500 font-medium">Заявок не найдено</p>
          </div>
        ) : (
          filteredRequests.map(req => (
            <div key={req.id} className="bg-white dark:bg-gray-800 p-5 rounded-3xl shadow-sm border border-gray-200 dark:border-gray-700 relative overflow-hidden transition-all hover:bg-gray-50 dark:hover:bg-gray-750">
               {req.status === RequestStatus.PENDING && (
                  <div className="absolute top-0 right-0 w-3 h-3 bg-red-500 rounded-full m-3 animate-pulse shadow-[0_0_8px_rgba(239,68,68,0.6)]"></div>
               )}
              <div className="flex justify-between mb-1">
                <span className="text-[10px] font-bold text-gray-400 uppercase tracking-widest">Заявка #{req.id}</span>
                <span className="text-xs font-medium text-gray-500">{req.startDate}</span>
              </div>
              
              <h3 className="font-bold text-xl text-gray-900 dark:text-gray-100 mb-1">{req.equipmentName}</h3>
              <p className="text-sm text-gray-500 dark:text-gray-400 mb-2 flex items-center gap-2">
                <span className="w-2 h-2 rounded-full bg-gray-300 dark:bg-gray-600"></span>
                {req.userName}
              </p>

              {req.rentDetails && (
                 <div className="mb-4 text-sm bg-gray-100 dark:bg-gray-700/30 p-2 rounded-lg inline-block border border-gray-200 dark:border-gray-700/50">
                    <span className="text-gray-500 dark:text-gray-400 mr-2">Запрос:</span>
                    <span className="text-gray-900 dark:text-white font-medium">{req.rentDetails}</span>
                 </div>
              )}
              
              <div className="bg-gray-50 dark:bg-gray-900 p-3 rounded-xl mb-4 flex justify-between items-center border border-gray-200 dark:border-gray-700">
                <span className="text-sm text-gray-500">Сумма заказа</span>
                <span className="text-xl font-black text-brand-yellow">{req.totalPrice.toLocaleString()} ₸</span>
              </div>

              {/* Таймер аренды (виден и админу) */}
              <RentalTimer 
                 startDate={req.startDate} 
                 endDate={req.endDate} 
                 status={req.status} 
              />
              
              {req.status === RequestStatus.PENDING ? (
                <div className="grid grid-cols-2 gap-3 mt-4">
                  <Button variant="danger" onClick={() => onStatusChange(req.id, RequestStatus.REJECTED)} className="text-sm py-2">
                    Отклонить
                  </Button>
                  <Button variant="primary" onClick={() => onStatusChange(req.id, RequestStatus.APPROVED)} className="text-sm py-2 shadow-none">
                    Одобрить
                  </Button>
                </div>
              ) : (
                <div className={`mt-4 text-center py-2.5 rounded-xl text-xs font-bold uppercase tracking-wider flex items-center justify-center gap-2 ${
                  req.status === RequestStatus.APPROVED 
                    ? 'bg-green-500/10 dark:bg-green-900/20 text-green-600 dark:text-green-400 border border-green-200 dark:border-green-900/30' 
                    : 'bg-red-500/10 dark:bg-red-900/20 text-red-600 dark:text-red-400 border border-red-200 dark:border-red-900/30'
                }`}>
                  <span>{req.status === RequestStatus.APPROVED ? '✓' : '✕'}</span>
                  {req.status === RequestStatus.APPROVED ? 'Заявка одобрена' : 'Заявка отклонена'}
                </div>
              )}
            </div>
          ))
        )}
      </div>
    </div>
  );
};
