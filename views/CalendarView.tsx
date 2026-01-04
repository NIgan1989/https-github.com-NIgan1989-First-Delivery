import React, { useState, useMemo } from 'react';
import { RentRequest, RequestStatus } from '../types';
import { Tooltip } from '../components/Tooltip';
import { useLanguage } from '../context/LanguageContext';

interface CalendarViewProps {
  requests: RentRequest[];
}

export const CalendarView: React.FC<CalendarViewProps> = ({ requests }) => {
  const { t } = useLanguage();
  const [currentDate, setCurrentDate] = useState(new Date());
  const [selectedDate, setSelectedDate] = useState<Date | null>(new Date());
  const [viewMode, setViewMode] = useState<'GRID' | 'LIST'>('GRID');

  // Helpers for Date manipulation
  const getDaysInMonth = (year: number, month: number) => new Date(year, month + 1, 0).getDate();
  const getFirstDayOfMonth = (year: number, month: number) => {
    const day = new Date(year, month, 1).getDay();
    return day === 0 ? 6 : day - 1; // Adjust to make Monday index 0
  };

  const year = currentDate.getFullYear();
  const month = currentDate.getMonth();

  // Translations for months and weekdays are now fetched via t() which returns arrays
  // We need to cast them properly or handle them if t() returns a string (fallback)
  const monthNames = (t('calendar.months') as unknown as string[]);
  const weekDays = (t('calendar.weekdays') as unknown as string[]);

  const handlePrevMonth = () => setCurrentDate(new Date(year, month - 1, 1));
  const handleNextMonth = () => setCurrentDate(new Date(year, month + 1, 1));

  // Filter requests active in the current month
  const getRequestsForDate = (date: Date) => {
    return requests.filter(req => {
      if (req.status === RequestStatus.REJECTED) return false;
      const start = new Date(req.startDate);
      const end = new Date(req.endDate);
      
      // Reset times for accurate date comparison
      const check = new Date(date.getFullYear(), date.getMonth(), date.getDate());
      const s = new Date(start.getFullYear(), start.getMonth(), start.getDate());
      const e = new Date(end.getFullYear(), end.getMonth(), end.getDate());

      return check >= s && check <= e;
    });
  };

  // Memoize calendar data
  const calendarDays = useMemo(() => {
    const daysInMonth = getDaysInMonth(year, month);
    const firstDayIndex = getFirstDayOfMonth(year, month);
    const days = [];

    // Previous month filler
    for (let i = 0; i < firstDayIndex; i++) {
      days.push(null);
    }

    // Actual days
    for (let i = 1; i <= daysInMonth; i++) {
      days.push(new Date(year, month, i));
    }

    return days;
  }, [year, month]);

  const selectedDayRequests = selectedDate ? getRequestsForDate(selectedDate) : [];

  return (
    <div className="pb-28 pt-8">
      {/* Header */}
      <div className="flex flex-col md:flex-row justify-between items-center mb-8 gap-4">
        <div>
          <h2 className="text-3xl sm:text-4xl font-black text-gray-900 dark:text-white mb-1">{t('calendar.title')}</h2>
          <p className="text-gray-500 text-sm">{t('calendar.subtitle')}</p>
        </div>

        <div className="flex bg-gray-100 dark:bg-gray-800 p-1 rounded-xl border border-gray-200 dark:border-gray-700">
          <Tooltip content={t('calendar.view_grid')}>
            <button
                onClick={() => setViewMode('GRID')}
                className={`px-4 py-2 rounded-lg text-xs font-bold uppercase tracking-wider transition-all ${
                viewMode === 'GRID' 
                    ? 'bg-white dark:bg-gray-700 text-brand-dark dark:text-white shadow-sm' 
                    : 'text-gray-500 dark:text-gray-400 hover:text-gray-900'
                }`}
            >
                {t('calendar.view_grid')}
            </button>
          </Tooltip>
          <Tooltip content={t('calendar.view_list')}>
            <button
                onClick={() => setViewMode('LIST')}
                className={`px-4 py-2 rounded-lg text-xs font-bold uppercase tracking-wider transition-all ${
                viewMode === 'LIST' 
                    ? 'bg-white dark:bg-gray-700 text-brand-dark dark:text-white shadow-sm' 
                    : 'text-gray-500 dark:text-gray-400 hover:text-gray-900'
                }`}
            >
                {t('calendar.view_list')}
            </button>
          </Tooltip>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        
        {/* Calendar Widget */}
        <div className="lg:col-span-2 bg-white dark:bg-gray-800 rounded-[2.5rem] p-6 shadow-sm border border-gray-200 dark:border-gray-700">
          {/* Month Navigation */}
          <div className="flex justify-between items-center mb-6 px-2">
            <Tooltip content={t('calendar.prev_month')}>
                <button onClick={handlePrevMonth} className="p-2 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-full transition-colors">
                <svg className="w-5 h-5 text-gray-600 dark:text-gray-300" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15 19l-7-7 7-7" /></svg>
                </button>
            </Tooltip>
            <h3 className="text-xl font-black text-gray-900 dark:text-white capitalize">
              {Array.isArray(monthNames) ? monthNames[month] : monthNames} <span className="text-gray-400">{year}</span>
            </h3>
            <Tooltip content={t('calendar.next_month')}>
                <button onClick={handleNextMonth} className="p-2 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-full transition-colors">
                <svg className="w-5 h-5 text-gray-600 dark:text-gray-300" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 5l7 7-7 7" /></svg>
                </button>
            </Tooltip>
          </div>

          {viewMode === 'GRID' ? (
            <>
              {/* Weekday Headers */}
              <div className="grid grid-cols-7 mb-2">
                {Array.isArray(weekDays) && weekDays.map(d => (
                  <div key={d} className="text-center text-[10px] font-bold text-gray-400 uppercase tracking-widest py-2">
                    {d}
                  </div>
                ))}
              </div>

              {/* Days Grid */}
              <div className="grid grid-cols-7 gap-1 sm:gap-2">
                {calendarDays.map((date, idx) => {
                  if (!date) return <div key={`empty-${idx}`} className="aspect-square"></div>;
                  
                  const dayReqs = getRequestsForDate(date);
                  const isToday = new Date().toDateString() === date.toDateString();
                  const isSelected = selectedDate?.toDateString() === date.toDateString();
                  const hasApproved = dayReqs.some(r => r.status === RequestStatus.APPROVED);
                  const hasPending = dayReqs.some(r => r.status === RequestStatus.PENDING);

                  return (
                    <div 
                      key={date.toISOString()}
                      onClick={() => setSelectedDate(date)}
                      className={`
                        aspect-square rounded-2xl flex flex-col items-center justify-center relative cursor-pointer transition-all border
                        ${isSelected 
                          ? 'bg-brand-yellow text-brand-dark border-brand-yellow shadow-lg shadow-brand-yellow/20 z-10 scale-105' 
                          : 'bg-gray-50 dark:bg-gray-900/50 text-gray-700 dark:text-gray-300 border-transparent hover:border-gray-200 dark:hover:border-gray-700'}
                      `}
                    >
                      <span className={`text-sm font-bold ${isToday && !isSelected ? 'text-brand-yellow' : ''}`}>
                        {date.getDate()}
                      </span>
                      
                      {/* Dots Indicators */}
                      <div className="flex gap-1 mt-1">
                        {hasApproved && (
                          <div className={`w-1.5 h-1.5 rounded-full ${isSelected ? 'bg-black/30' : 'bg-green-500'}`}></div>
                        )}
                        {hasPending && (
                          <div className={`w-1.5 h-1.5 rounded-full ${isSelected ? 'bg-black/30' : 'bg-orange-400'}`}></div>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </>
          ) : (
            <div className="space-y-2 h-[400px] overflow-y-auto no-scrollbar">
               {calendarDays.filter(d => d !== null).map((date) => {
                 const d = date as Date;
                 const dayReqs = getRequestsForDate(d);
                 const isToday = new Date().toDateString() === d.toDateString();
                 
                 return (
                   <div 
                     key={d.toISOString()} 
                     onClick={() => setSelectedDate(d)}
                     className={`flex items-center p-3 rounded-2xl cursor-pointer transition-colors border ${
                       selectedDate?.toDateString() === d.toDateString()
                        ? 'bg-brand-yellow/10 border-brand-yellow'
                        : 'bg-gray-50 dark:bg-gray-900/50 border-transparent hover:bg-gray-100 dark:hover:bg-gray-700/50'
                     }`}
                   >
                     <div className={`w-10 text-center font-bold ${isToday ? 'text-brand-yellow' : 'text-gray-500 dark:text-gray-400'}`}>
                        {d.getDate()}
                     </div>
                     <div className="flex-1 ml-4">
                        <div className="flex gap-1 flex-wrap">
                          {dayReqs.length > 0 ? (
                            dayReqs.map(r => (
                              <span key={r.id} className={`inline-block w-2 h-2 rounded-full ${
                                r.status === RequestStatus.APPROVED ? 'bg-green-500' : 'bg-orange-400'
                              }`}></span>
                            ))
                          ) : (
                            <span className="text-xs text-gray-400">{t('calendar.no_events')}</span>
                          )}
                        </div>
                     </div>
                     {dayReqs.length > 0 && (
                        <span className="text-xs font-bold text-gray-900 dark:text-white bg-white dark:bg-gray-800 px-2 py-1 rounded-md shadow-sm">
                          {dayReqs.length}
                        </span>
                     )}
                   </div>
                 );
               })}
            </div>
          )}
        </div>

        {/* Selected Day Details */}
        <div className="lg:col-span-1">
          <div className="bg-white dark:bg-gray-800 rounded-[2.5rem] p-6 shadow-sm border border-gray-200 dark:border-gray-700 h-full">
            <h3 className="text-lg font-black text-gray-900 dark:text-white mb-6 flex items-center gap-2">
              <span>📅</span>
              {selectedDate 
                ? selectedDate.toLocaleDateString(useLanguage().language === 'en' ? 'en-US' : useLanguage().language === 'kz' ? 'kk-KZ' : 'ru-RU', { day: 'numeric', month: 'long', weekday: 'long' }) 
                : t('calendar.select_date')}
            </h3>

            <div className="space-y-4">
              {selectedDayRequests.length > 0 ? (
                selectedDayRequests.map(req => (
                  <div key={req.id} className="bg-gray-50 dark:bg-gray-900/50 p-4 rounded-2xl border border-gray-100 dark:border-gray-700/50">
                    <div className="flex justify-between items-start mb-2">
                      <span className={`text-[10px] font-black uppercase px-2 py-0.5 rounded-md ${
                        req.status === RequestStatus.APPROVED 
                          ? 'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400' 
                          : 'bg-orange-100 text-orange-700 dark:bg-orange-900/30 dark:text-orange-400'
                      }`}>
                        {req.status === RequestStatus.APPROVED ? t('requests.status_approved') : t('requests.status_pending')}
                      </span>
                      <span className="text-[10px] text-gray-400 font-bold">
                         {new Date(req.startDate).getHours()}:00 - {new Date(req.endDate).getHours()}:00
                      </span>
                    </div>
                    <h4 className="font-bold text-gray-900 dark:text-white text-sm leading-tight mb-1">{req.equipmentName}</h4>
                    <p className="text-xs text-gray-500 dark:text-gray-400">{req.userName}</p>
                  </div>
                ))
              ) : (
                <div className="text-center py-12 opacity-50">
                  <div className="text-4xl mb-2">💤</div>
                  <p className="text-sm font-bold text-gray-500">{t('calendar.no_bookings')}</p>
                </div>
              )}
            </div>
          </div>
        </div>

      </div>
    </div>
  );
};