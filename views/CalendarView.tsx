import React, { useState, useMemo } from 'react';
import { RentRequest, RequestStatus } from '../types';
import { Tooltip } from '../components/Tooltip';
import { useLanguage } from '../context/LanguageContext';
import { Icons } from '../components/Icons';
import { FleetTimeline } from '../components/FleetTimeline';
import { Equipment } from '../types';

interface CalendarViewProps {
  requests: RentRequest[];
  equipmentList?: Equipment[];
  isAdmin?: boolean;
}

export const CalendarView: React.FC<CalendarViewProps> = ({ requests, equipmentList = [], isAdmin = false }) => {
  const { t, language } = useLanguage();
  const [currentDate, setCurrentDate] = useState(new Date());
  const [selectedDate, setSelectedDate] = useState<Date | null>(new Date());
  const [viewMode, setViewMode] = useState<'GRID' | 'LIST' | 'FLEET'>(isAdmin ? 'FLEET' : 'GRID');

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
    <div>
      {/* Header */}
      <header className="page-header">
        <div>
          <h1 className="page-title">{t('calendar.title')}</h1>
          <p className="page-subtitle">{t('calendar.subtitle')}</p>
        </div>
        <div className="flex items-center gap-4">
          <div className="hidden md:flex items-center gap-4 text-xs text-gray-500 dark:text-gray-400">
            <span className="inline-flex items-center gap-1.5"><span className="w-2 h-2 rounded-full bg-success" />{t('requests.status_approved')}</span>
            <span className="inline-flex items-center gap-1.5"><span className="w-2 h-2 rounded-full bg-warning" />{t('requests.status_pending')}</span>
          </div>
          <div className="segmented" role="group">
            {isAdmin && <button onClick={() => setViewMode('FLEET')} aria-pressed={viewMode === 'FLEET'} className={`segmented-item ${viewMode === 'FLEET' ? 'segmented-item-active' : ''}`}><Icons.Truck size={16} />Парк</button>}
            <button onClick={() => setViewMode('GRID')} aria-pressed={viewMode === 'GRID'} className={`segmented-item ${viewMode === 'GRID' ? 'segmented-item-active' : ''}`}><Icons.Grid size={16} />{t('calendar.view_grid')}</button>
            <button onClick={() => setViewMode('LIST')} aria-pressed={viewMode === 'LIST'} className={`segmented-item ${viewMode === 'LIST' ? 'segmented-item-active' : ''}`}><Icons.List size={16} />{t('calendar.view_list')}</button>
          </div>
        </div>
      </header>

 {viewMode === 'FLEET' ? (
      <div>
        <div className="flex items-center justify-between mb-4">
          <button onClick={handlePrevMonth} aria-label={t('calendar.prev_month')} className="w-10 h-10 rounded-full flex items-center justify-center hover:bg-gray-100 dark:hover:bg-white/[0.05]"><Icons.ChevronLeft size={20} /></button>
          <h3 className="text-lg font-bold capitalize m-0">{Array.isArray(monthNames) ? monthNames[month] : monthNames} <span className="text-gray-400">{year}</span></h3>
          <button onClick={handleNextMonth} aria-label={t('calendar.next_month')} className="w-10 h-10 rounded-full flex items-center justify-center hover:bg-gray-100 dark:hover:bg-white/[0.05]"><Icons.ChevronRight size={20} /></button>
        </div>
        <FleetTimeline equipmentList={equipmentList} requests={requests} year={year} month={month} />
        <div className="flex items-center gap-4 mt-3 text-xs text-gray-500">
          <span className="inline-flex items-center gap-1.5"><span className="w-4 h-2.5 rounded bg-brand-yellow-500" />Одобрено</span>
          <span className="inline-flex items-center gap-1.5"><span className="w-4 h-2.5 rounded border border-dashed border-warning bg-warning/10" />Ждёт решения</span>
          <span className="hidden sm:inline">Полоса под названием: загрузка за месяц</span>
        </div>
      </div>
      ) : (
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 lg:gap-6">
        
        {/* Calendar Widget */}
        <div className="lg:col-span-2 card p-4 sm:p-6">
          {/* Month Navigation */}
          <div className="flex justify-between items-center mb-6 px-2">
            <Tooltip content={t('calendar.prev_month')}>
                <button onClick={handlePrevMonth} aria-label={t('calendar.prev_month')} className="p-2 hover:bg-gray-100 dark:hover:bg-white/[0.05] rounded-full transition-colors">
                <svg className="w-5 h-5 text-gray-600 dark:text-gray-300" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15 19l-7-7 7-7" /></svg>
                </button>
            </Tooltip>
            <h3 className="text-xl font-bold text-gray-900 dark:text-gray-100 capitalize">
              {Array.isArray(monthNames) ? monthNames[month] : monthNames} <span className="text-gray-400">{year}</span>
            </h3>
            <Tooltip content={t('calendar.next_month')}>
                <button onClick={handleNextMonth} aria-label={t('calendar.next_month')} className="p-2 hover:bg-gray-100 dark:hover:bg-white/[0.05] rounded-full transition-colors">
                <svg className="w-5 h-5 text-gray-600 dark:text-gray-300" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 5l7 7-7 7" /></svg>
                </button>
            </Tooltip>
          </div>

          {viewMode === 'GRID' ? (
            <>
              {/* Weekday Headers */}
              <div className="grid grid-cols-7 mb-2">
                {Array.isArray(weekDays) && weekDays.map(d => (
                  <div key={d} className="text-center text-xs font-bold text-gray-400 py-2">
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
                        aspect-square sm:aspect-auto sm:h-16 rounded-xl flex flex-col items-center justify-center relative cursor-pointer transition-colors border
                        ${isSelected 
                          ? 'bg-gray-900 text-white border-gray-900 dark:bg-brand-yellow-500 dark:text-gray-900 dark:border-brand-yellow-500' 
                          : isToday
                            ? 'bg-brand-yellow-50 dark:bg-brand-yellow-500/10 text-gray-900 dark:text-gray-100 border-brand-yellow-500/60'
                            : 'bg-transparent text-gray-700 dark:text-gray-300 border-transparent hover:bg-gray-100 dark:hover:bg-white/[0.05]'}
                      `}
                    >
                      <span className={`text-sm tabular ${isToday || isSelected ? 'font-semibold' : 'font-medium'}`}>
                        {date.getDate()}
                      </span>
                      
                      {/* Dots Indicators */}
                      <div className="flex gap-1 mt-1">
                        {hasApproved && (
                          <div className={`w-1.5 h-1.5 rounded-full ${isSelected ? 'bg-current opacity-60' : 'bg-success'}`}></div>
                        )}
                        {hasPending && (
                          <div className={`w-1.5 h-1.5 rounded-full ${isSelected ? 'bg-current opacity-60' : 'bg-warning'}`}></div>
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
                        ? 'bg-brand-yellow-50 dark:bg-brand-yellow-500/10 border-brand-yellow-500/60'
                        : 'bg-transparent border-transparent hover:bg-gray-100 dark:hover:bg-white/[0.05]'
                     }`}
                   >
                     <div className={`w-10 text-center font-bold ${isToday ? 'text-accent' : 'text-gray-500 dark:text-gray-400'}`}>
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
                        <span className="text-xs font-bold text-gray-900 dark:text-gray-100 bg-white dark:bg-surface px-2 py-1 rounded-md shadow-sm">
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
          <div className="card p-5 sm:p-6 h-full">
            <h3 className="text-base font-semibold mb-4 flex items-center gap-2 first-letter:uppercase">
              <Icons.Calendar size={18} className="text-gray-400" />
              {selectedDate 
                ? selectedDate.toLocaleDateString(language === 'en' ? 'en-US' : language === 'kz' ? 'kk-KZ' : 'ru-RU', { day: 'numeric', month: 'long', weekday: 'long' }) 
                : t('calendar.select_date')}
            </h3>

            <div className="space-y-3">
              {selectedDayRequests.length > 0 ? (
                selectedDayRequests.map(req => (
                  <div key={req.id} className={`p-4 rounded-2xl bg-gray-50 dark:bg-white/[0.03] border-l-[3px] ${req.status === RequestStatus.APPROVED ? 'border-success' : 'border-warning'}`}>
                    <div className="flex justify-between items-start mb-2">
                      <span className={`badge ${req.status === RequestStatus.APPROVED ? 'badge-success' : 'badge-warning'}`}>
                        {req.status === RequestStatus.APPROVED ? t('requests.status_approved') : t('requests.status_pending')}
                      </span>
                      <span className="text-xs text-gray-500 tabular">
                         {new Date(req.startDate).toLocaleTimeString('ru-RU', { hour: '2-digit', minute: '2-digit' })}–{new Date(req.endDate).toLocaleTimeString('ru-RU', { hour: '2-digit', minute: '2-digit' })}
                      </span>
                    </div>
                    <h4 className="font-semibold text-gray-900 dark:text-gray-100 text-sm leading-snug mb-1">{req.equipmentName}</h4>
                    <p className="text-xs text-gray-500 dark:text-gray-400 m-0">{req.userName}</p>
                  </div>
                ))
              ) : (
                <div className="text-center py-10">
                  <span className="w-11 h-11 mx-auto rounded-2xl bg-gray-100 dark:bg-white/[0.06] text-gray-400 flex items-center justify-center mb-3"><Icons.Calendar size={20} /></span>
                  <p className="text-sm text-gray-500 m-0">{t('calendar.no_bookings')}</p>
                </div>
              )}
            </div>
          </div>
        </div>

      </div>
      )}
    </div>
  );
};
