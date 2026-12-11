import React, { useMemo, useState } from 'react';
import { RentRequest } from '../types';
import { Icons } from './Icons';
import { approvedFor, dayState, sameDay, startOfDay, DayState } from '../lib/rental';
import { useLanguage } from '../context/LanguageContext';

interface Props {
  equipmentId: string;
  requests: RentRequest[];
  /** Request being edited: its own booking does not count as busy */
  excludeId?: string;
  /** Selected range (days only). Omit both for a read-only availability view. */
  rangeStart?: Date | null;
  rangeEnd?: Date | null;
  onSelect?: (start: Date, end: Date) => void;
}

const addDays = (d: Date, n: number) => { const x = new Date(d); x.setDate(x.getDate() + n); return x; };

/**
 * Month calendar that shows when a machine is booked and (optionally) lets the user pick a date range.
 * Fully booked days are struck through and can't be picked; partly booked days get a dot.
 */
export const AvailabilityCalendar: React.FC<Props> = ({ equipmentId, requests, excludeId, rangeStart, rangeEnd, onSelect }) => {
  const { t, locale } = useLanguage();
  const today = startOfDay(new Date());
  const [month, setMonth] = useState(() => {
    const base = rangeStart || today;
    return new Date(base.getFullYear(), base.getMonth(), 1);
  });
  const selectable = !!onSelect;
  const bookings = useMemo(() => approvedFor(equipmentId, requests, excludeId), [equipmentId, requests, excludeId]);

  // 6 weeks starting on Monday
  const first = new Date(month);
  const offset = (first.getDay() + 6) % 7;
  const gridStart = addDays(first, -offset);
  const weeks = Math.ceil((offset + new Date(month.getFullYear(), month.getMonth() + 1, 0).getDate()) / 7);
  const days = Array.from({ length: weeks * 7 }, (_, i) => addDays(gridStart, i));
  const states = new Map<number, DayState>(days.map(d => [d.getTime(), dayState(d, bookings)]));

  const weekdayNames = Array.from({ length: 7 }, (_, i) => addDays(new Date(2024, 0, 1), i).toLocaleDateString(locale, { weekday: 'short' }).replace('.', ''));
  const monthTitle = month.toLocaleDateString(locale, { month: 'long', year: 'numeric' });
  const canPrev = month > new Date(today.getFullYear(), today.getMonth(), 1);

  const rangeHasFullDay = (a: Date, b: Date) => {
    for (let d = addDays(a, 1); d < b; d = addDays(d, 1)) if (dayState(d, bookings) === 'full') return true;
    return false;
  };

  // First tap picks the start day (a one-day booking), the next tap on a later day sets the end
  const [awaitingEnd, setAwaitingEnd] = useState(false);
  const pick = (d: Date) => {
    if (!onSelect) return;
    if (awaitingEnd && rangeStart && d > rangeStart && !rangeHasFullDay(rangeStart, d)) {
      onSelect(rangeStart, d); setAwaitingEnd(false);
    } else {
      onSelect(d, d); setAwaitingEnd(true);
    }
  };

  // Upcoming busy periods (next 60 days) as a short readable list
  const busyList = useMemo(() => {
    const horizon = addDays(today, 60).getTime();
    return bookings
      .filter(r => new Date(r.endDate).getTime() > Date.now() && new Date(r.startDate).getTime() < horizon)
      .sort((a, b) => +new Date(a.startDate) - +new Date(b.startDate))
      .slice(0, 4);
  }, [bookings]);

  const fmt = (iso: string) => new Date(iso).toLocaleString(locale, { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });

  return (
    <div className="rounded-2xl border border-gray-200/80 dark:border-white/[0.08] p-3 sm:p-4">
      <div className="flex items-center justify-between mb-2">
        <button type="button" onClick={() => setMonth(new Date(month.getFullYear(), month.getMonth() - 1, 1))} disabled={!canPrev}
          aria-label={t('avail.prev')} className="w-9 h-9 rounded-full flex items-center justify-center text-gray-500 hover:bg-gray-100 dark:hover:bg-white/[0.06] disabled:opacity-30 disabled:pointer-events-none">
          <Icons.ChevronLeft size={18} />
        </button>
        <div className="text-sm font-semibold capitalize" aria-live="polite">{monthTitle}</div>
        <button type="button" onClick={() => setMonth(new Date(month.getFullYear(), month.getMonth() + 1, 1))}
          aria-label={t('avail.next')} className="w-9 h-9 rounded-full flex items-center justify-center text-gray-500 hover:bg-gray-100 dark:hover:bg-white/[0.06]">
          <Icons.ChevronRight size={18} />
        </button>
      </div>

      <div className="grid grid-cols-7 text-center mb-1">
        {weekdayNames.map((w, i) => (
          <div key={i} className={`text-[11px] font-medium uppercase tracking-wide py-1 ${i >= 5 ? 'text-gray-400' : 'text-gray-500 dark:text-gray-400'}`}>{w}</div>
        ))}
      </div>

      <div className="grid grid-cols-7 gap-y-1" role="grid">
        {days.map(d => {
          const inMonth = d.getMonth() === month.getMonth();
          const past = d < today;
          const state = states.get(d.getTime())!;
          const isStart = !!rangeStart && sameDay(d, rangeStart);
          const isEnd = !!rangeEnd && sameDay(d, rangeEnd);
          const inRange = !!rangeStart && !!rangeEnd && d > rangeStart && d < rangeEnd;
          const multi = !!rangeStart && !!rangeEnd && !sameDay(rangeStart, rangeEnd);
          const disabled = !selectable || past || state === 'full';
          const label = `${d.toLocaleDateString(locale, { day: 'numeric', month: 'long' })}: ${state === 'full' ? t('avail.full') : state === 'partial' ? t('avail.partial') : t('x.free')}`;

          if (!inMonth) return <div key={d.getTime()} aria-hidden="true" />;

          return (
            <div key={d.getTime()} className="relative h-10 flex items-center justify-center">
              {/* Range band behind the circles */}
              {multi && (inRange || isStart || isEnd) && (
                <span className={`absolute inset-y-0.5 bg-brand-500/10 dark:bg-brand-500/20 ${isStart ? 'left-1/2 right-0' : isEnd ? 'left-0 right-1/2' : 'inset-x-0'}`} />
              )}
              <button
                type="button"
                disabled={disabled}
                onClick={() => pick(d)}
                aria-label={label}
                aria-pressed={selectable ? isStart || isEnd || inRange : undefined}
                className={[
                  'relative w-10 h-10 rounded-full text-sm tabular flex flex-col items-center justify-center transition-colors',
                  isStart || isEnd
                    ? 'bg-brand-500 text-white font-semibold shadow-sm'
                    : state === 'full'
                      ? 'text-rose-500/80 dark:text-rose-300/70 line-through decoration-2 bg-rose-50 dark:bg-rose-400/10'
                      : past
                        ? 'text-gray-300 dark:text-gray-600'
                        : inRange ? 'text-brand-700 dark:text-brand-200 font-medium' : 'text-gray-800 dark:text-gray-200',
                  selectable && !disabled && !(isStart || isEnd) ? 'hover:bg-gray-100 dark:hover:bg-white/[0.07]' : '',
                  !selectable ? 'cursor-default' : '',
                  sameDay(d, today) && !(isStart || isEnd) ? 'ring-1 ring-inset ring-gray-300 dark:ring-white/20' : '',
                ].join(' ')}
              >
                {d.getDate()}
                {state === 'partial' && !past && (
                  <span className={`absolute bottom-1 w-1 h-1 rounded-full ${isStart || isEnd ? 'bg-white' : 'bg-amber-500'}`} />
                )}
              </button>
            </div>
          );
        })}
      </div>

      <div className="flex flex-wrap items-center gap-x-4 gap-y-1 mt-3 pt-3 border-t border-gray-100 dark:border-white/[0.06] text-[11px] text-gray-500 dark:text-gray-400">
        <span className="inline-flex items-center gap-1.5"><span className="w-3 h-3 rounded-full ring-1 ring-inset ring-gray-300 dark:ring-white/20" />{t('avail.free')}</span>
        <span className="inline-flex items-center gap-1.5"><span className="w-1.5 h-1.5 rounded-full bg-amber-500" />{t('avail.partial')}</span>
        <span className="inline-flex items-center gap-1.5"><span className="w-3 h-3 rounded-full bg-rose-100 dark:bg-rose-400/20" />{t('avail.full')}</span>
      </div>

      {busyList.length > 0 && (
        <div className="mt-3">
        <div className="text-xs font-medium text-gray-500 dark:text-gray-400 mb-1.5">{t('avail.booked_list')}</div>
        <ul className="space-y-1.5">
          {busyList.map(r => (
            <li key={r.id} className="flex items-center gap-2 text-xs text-gray-600 dark:text-gray-300">
              <span className="w-1 self-stretch rounded-full bg-rose-400/70" />
              <span className="tabular">{fmt(r.startDate)} — {fmt(r.endDate)}</span>
            </li>
          ))}
        </ul>
        </div>
      )}
    </div>
  );
};
