import React, { useEffect, useRef } from 'react';
import { Equipment, RentRequest, RequestStatus } from '../types';
import { useLanguage } from '../context/LanguageContext';

interface Props {
  equipmentList: Equipment[];
  requests: RentRequest[];
  year: number;
  month: number; // 0-based
}

const DAY_W = 34; // px per day column

/** Gantt-style fleet load for one month: a row per machine, a bar per booking */
export const FleetTimeline: React.FC<Props> = ({ equipmentList, requests, year, month }) => {
  const { t, locale } = useLanguage();
  const NAME_W = typeof window !== 'undefined' && window.innerWidth < 640 ? 128 : 176;
  const scroller = useRef<HTMLDivElement>(null);
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const monthStart = new Date(year, month, 1);
  const monthEnd = new Date(year, month + 1, 1);
  const today = new Date();
  const todayIdx = today.getFullYear() === year && today.getMonth() === month ? today.getDate() - 1 : -1;
  const dayMs = 86400000;

  // Open on today (or the 1st for other months) instead of always day 1
  useEffect(() => {
    if (scroller.current) scroller.current.scrollLeft = todayIdx > 0 ? Math.max(0, (todayIdx - 1) * DAY_W) : 0;
  }, [year, month, todayIdx]);

  const rows = equipmentList.map(eq => {
    const bookings = requests
      .filter(r => r.equipmentId === eq.id && r.status !== RequestStatus.REJECTED)
      .filter(r => new Date(r.startDate) < monthEnd && new Date(r.endDate) > monthStart)
      .map(r => {
        const s = Math.max(+new Date(r.startDate), +monthStart);
        const e = Math.min(+new Date(r.endDate), +monthEnd);
        return { r, left: ((s - +monthStart) / dayMs) * DAY_W, width: Math.max(((e - s) / dayMs) * DAY_W, 6) };
      });
    const busyHours = bookings.filter(b => b.r.status === RequestStatus.APPROVED).reduce((sum, b) => sum + (b.width / DAY_W) * 24, 0);
    return { eq, bookings, load: Math.min(100, Math.round((busyHours / (daysInMonth * 24)) * 100)) };
  });

  return (
    <div className="card overflow-hidden">
      <div ref={scroller} className="overflow-x-auto overscroll-x-contain">
        <div style={{ width: NAME_W + daysInMonth * DAY_W }}>
          {/* Day header */}
          <div className="flex border-b border-gray-200/80 dark:border-white/[0.07] sticky top-0 bg-white dark:bg-surface z-[2]">
            <div className="shrink-0 sticky left-0 z-[3] bg-white dark:bg-surface px-4 py-2 text-xs font-medium text-gray-500 border-r border-gray-100 dark:border-white/[0.06]" style={{ width: NAME_W }}>{t('fleet.head')}</div>
            {Array.from({ length: daysInMonth }, (_, i) => {
              const d = new Date(year, month, i + 1);
              const weekend = d.getDay() === 0 || d.getDay() === 6;
              return (
                <div key={i} className={`shrink-0 text-center py-2 text-[11px] tabular ${i === todayIdx ? 'text-gray-900 font-bold dark:text-brand-400' : weekend ? 'text-gray-400' : 'text-gray-500 dark:text-gray-400'}`} style={{ width: DAY_W }}>{i + 1}</div>
              );
            })}
          </div>

          {rows.map(({ eq, bookings, load }) => (
            <div key={eq.id} className="flex border-b last:border-b-0 border-gray-100 dark:border-white/[0.05] h-12">
              <div className="shrink-0 sticky left-0 z-[1] bg-white dark:bg-surface px-4 flex flex-col justify-center border-r border-gray-100 dark:border-white/[0.06]" style={{ width: NAME_W }}>
                <div className="text-[13px] font-medium truncate text-gray-900 dark:text-gray-100" title={eq.name}>{eq.name}</div>
                <div className="flex items-center gap-1.5 mt-1">
                  <div className="h-1 flex-1 rounded-full bg-gray-100 dark:bg-white/[0.08] overflow-hidden"><div className="h-full rounded-full bg-brand-500" style={{ width: `${load}%` }} /></div>
                  <span className="text-[10px] text-gray-500 tabular w-7 text-right">{load}%</span>
                </div>
              </div>
              <div className="relative" style={{ width: daysInMonth * DAY_W }}>
                {/* weekend + today shading */}
                {Array.from({ length: daysInMonth }, (_, i) => {
                  const d = new Date(year, month, i + 1);
                  const weekend = d.getDay() === 0 || d.getDay() === 6;
                  return (weekend || i === todayIdx) ? (
                    <div key={i} className={`absolute inset-y-0 ${i === todayIdx ? 'bg-brand-500/10 border-x border-brand-500/30' : 'bg-gray-50 dark:bg-white/[0.02]'}`} style={{ left: i * DAY_W, width: DAY_W }} />
                  ) : null;
                })}
                {bookings.map(({ r, left, width }) => (
                  <div
                    key={r.id}
                    title={`${r.userCompany || r.userName}: ${new Date(r.startDate).toLocaleString(locale, { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })} — ${new Date(r.endDate).toLocaleString(locale, { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })}`}
                    className={`absolute top-2.5 h-7 rounded-lg px-2 flex items-center text-[11px] font-medium truncate ${
                      r.status === RequestStatus.APPROVED
                        ? 'bg-brand-500 text-white'
                        : 'border border-dashed border-warning text-warning bg-warning/10'
                    }`}
                    style={{ left, width }}
                  >
                    {width > 50 ? (r.userCompany || r.userName) : ''}
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
