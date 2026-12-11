import React, { useMemo, useState } from 'react';
import { Button } from './Button';
import { Icons } from './Icons';
import { Equipment, RentRequest } from '../types';
import { AvailabilityCalendar } from './AvailabilityCalendar';
import { approvedFor, busyOnDay, sameDay, startOfDay } from '../lib/rental';
import { useBackToClose, useDragToClose } from '../lib/mobile';
import { useLanguage } from '../context/LanguageContext';

interface RentModalProps {
  equipment: Equipment;
  existingRequests?: RentRequest[];
  onClose: () => void;
  initialData?: RentRequest;
  /** Current user: recent work sites are suggested from their own requests only */
  userId?: string;
  onSubmit: (startDate: Date, endDate: Date, totalPrice: number, details: string, workSite: string) => void;
}

const pad = (n: number) => (n < 10 ? '0' + n : '' + n);
const hhmm = (d: Date) => `${pad(d.getHours())}:${pad(d.getMinutes())}`;
const SLOTS = Array.from({ length: 48 }, (_, i) => `${pad(Math.floor(i / 2))}:${i % 2 ? '30' : '00'}`);
const at = (day: Date, time: string) => {
  const [h, m] = time.split(':').map(Number);
  const d = startOfDay(day); d.setHours(h, m, 0, 0); return d;
};

/** Default for a new booking: today from the next full hour (or tomorrow 09:00 late in the day) until 18:00 */
const defaults = () => {
  const now = new Date();
  if (now.getHours() < 16) return { day: startOfDay(now), start: `${pad(now.getHours() + 1)}:00`, end: '18:00' };
  const tmr = startOfDay(now); tmr.setDate(tmr.getDate() + 1);
  return { day: tmr, start: '09:00', end: '18:00' };
};

export const RentModal: React.FC<RentModalProps> = ({ equipment, existingRequests = [], onClose, onSubmit, initialData, userId }) => {
  const { t, locale } = useLanguage();

  const init = useMemo(() => {
    if (initialData) {
      const s = new Date(initialData.startDate), e = new Date(initialData.endDate);
      return { dayStart: startOfDay(s), dayEnd: startOfDay(e), start: hhmm(s), end: hhmm(e), site: initialData.workSite || '' };
    }
    const d = defaults();
    // If the machine is busy at the default time, start right after that booking ends
    const busy = approvedFor(equipment.id, existingRequests);
    let s = at(d.day, d.start), e = at(d.day, d.end);
    for (let i = 0; i < 20; i++) {
      const hit = busy.find(r => s < new Date(r.endDate) && e > new Date(r.startDate));
      if (!hit) break;
      s = new Date(Math.ceil(new Date(hit.endDate).getTime() / 1800000) * 1800000);
      e = s.getHours() < 14 && s.getHours() >= 6 ? at(s, '18:00') : new Date(s.getTime() + 4 * 3600000);
    }
    return { dayStart: startOfDay(s), dayEnd: startOfDay(e), start: hhmm(s), end: hhmm(e), site: '' };
  }, [initialData]);

  const [dayStart, setDayStart] = useState<Date>(init.dayStart);
  const [dayEnd, setDayEnd] = useState<Date>(init.dayEnd);
  const [startTime, setStartTime] = useState(init.start);
  const [endTime, setEndTime] = useState(init.end);
  const [workSite, setWorkSite] = useState(init.site);
  const [openTime, setOpenTime] = useState<'start' | 'end' | null>(null);
  const [touched, setTouched] = useState(false);

  const startDate = at(dayStart, startTime);
  const endDate = at(dayEnd, endTime);
  const bookings = useMemo(() => approvedFor(equipment.id, existingRequests, initialData?.id), [equipment.id, existingRequests, initialData?.id]);

  // Addresses this user already rented to: offered as suggestions in the field
  const pastSites = useMemo(() => Array.from(new Set(existingRequests.filter(r => !!userId && r.userId === userId).map(r => r.workSite).filter(Boolean) as string[])).slice(0, 8), [existingRequests, userId]);

  const overlap = bookings.find(r => startDate < new Date(r.endDate) && endDate > new Date(r.startDate));
  const diffMs = endDate.getTime() - startDate.getTime();
  const hoursCount = diffMs > 0 ? Math.ceil(diffMs / 3600000) : 0;
  const totalPrice = hoursCount * equipment.pricePerHour;
  const inPast = startDate.getTime() < Date.now() - 15 * 60000 && !initialData;
  const siteMissing = !workSite.trim();

  const fmtDay = (d: Date) => d.toLocaleDateString(locale, { day: 'numeric', month: 'short', weekday: 'short' });
  const fmtDayShort = (d: Date) => d.toLocaleDateString(locale, { day: 'numeric', month: 'short' });

  // When a time list opens: bring it into view and scroll to the chosen (or first free) slot
  const slotsRef = React.useRef<HTMLDivElement>(null);
  React.useEffect(() => {
    const el = slotsRef.current; if (!el) return;
    const target = el.querySelector<HTMLElement>('[data-active="true"]') || el.querySelector<HTMLElement>('button:not([disabled])');
    if (target) el.scrollTop = Math.max(0, target.offsetTop - 8);
    el.parentElement?.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
  }, [openTime]);
  const fmtRange = (iso1: string, iso2: string) => {
    const o: Intl.DateTimeFormatOptions = { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' };
    return t('rent.overlap', { from: new Date(iso1).toLocaleString(locale, o), to: new Date(iso2).toLocaleString(locale, o) });
  };

  const durationLabel = () => {
    const d = Math.floor(hoursCount / 24), h = hoursCount % 24;
    if (!d) return `${hoursCount} ${t('ui.hours_short')}`;
    return `${t('rent.days_n', { n: d })}${h ? ` ${h} ${t('ui.hours_short')}` : ''}`;
  };

  const error = diffMs <= 0 ? t('rent.end_after_start') : overlap ? fmtRange(overlap.startDate, overlap.endDate) : inPast ? t('rent.in_past') : null;

  /** Slot is unavailable when its half-hour overlaps a booking (start: [t, t+30), end: [t-30, t)) */
  const slotBusy = (day: Date, time: string, kind: 'start' | 'end') => {
    const t0 = at(day, time).getTime();
    const [a, b] = kind === 'start' ? [t0, t0 + 1800000] : [t0 - 1800000, t0];
    return busyOnDay(day, bookings).some(p => a < p.to.getTime() && b > p.from.getTime());
  };
  const slotDisabled = (time: string, kind: 'start' | 'end') => {
    if (kind === 'start') return at(dayStart, time).getTime() < Date.now() - 15 * 60000 && !initialData;
    return sameDay(dayStart, dayEnd) && time <= startTime;
  };

  const handleSelectDays = (s: Date, e: Date) => {
    setDayStart(s); setDayEnd(e);
    // Keep a sensible time window when picking a single day
    if (sameDay(s, e) && endTime <= startTime) setEndTime('18:00');
  };

  const handleSubmit = () => {
    setTouched(true);
    if (error || siteMissing) return;
    const o: Intl.DateTimeFormatOptions = { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' };
    const details = t('rent.details', { h: hoursCount, from: startDate.toLocaleDateString(locale, o), to: endDate.toLocaleDateString(locale, o) });
    onSubmit(startDate, endDate, totalPrice, details, workSite.trim());
  };

  useBackToClose(onClose);
  const { sheetRef, handlers } = useDragToClose(onClose);
  React.useEffect(() => {
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose(); };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  const TimeField = ({ kind }: { kind: 'start' | 'end' }) => {
    const day = kind === 'start' ? dayStart : dayEnd;
    const value = kind === 'start' ? startTime : endTime;
    const open = openTime === kind;
    return (
      <button type="button" onClick={() => setOpenTime(open ? null : kind)} aria-expanded={open}
        className={`text-left rounded-2xl border px-3.5 py-2.5 transition-colors ${open ? 'border-brand-500 ring-4 ring-brand-500/15' : 'border-gray-200 dark:border-white/[0.08] hover:border-gray-300 dark:hover:border-white/[0.14]'}`}>
        <div className="text-[11px] font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wide">{kind === 'start' ? t('rent.start_short') : t('rent.end_short')}</div>
        <div className="flex items-center justify-between gap-2 mt-0.5">
          <span className="text-sm text-gray-700 dark:text-gray-300 truncate">{fmtDayShort(day)}</span>
          <span className="text-base font-semibold tabular text-gray-900 dark:text-gray-100 inline-flex items-center gap-1"><Icons.Clock size={14} className="text-gray-400" />{value}</span>
        </div>
      </button>
    );
  };

  const SlotGrid = ({ kind }: { kind: 'start' | 'end' }) => {
    const day = kind === 'start' ? dayStart : dayEnd;
    const value = kind === 'start' ? startTime : endTime;
    // Same-day end can't be 00:00; on a later day 00:00 (midnight) is a valid end
    const list = kind === 'end' && sameDay(dayStart, dayEnd) ? SLOTS.slice(1) : SLOTS;
    const busyParts = busyOnDay(day, bookings);
    return (
      <div className="mt-2 rounded-2xl bg-gray-50 dark:bg-white/[0.03] p-3 animate-fade-in">
        {busyParts.length > 0 && (
          <div className="flex items-start gap-2 text-xs text-gray-600 dark:text-gray-300 mb-2.5">
            <Icons.Info size={14} className="mt-0.5 shrink-0 text-amber-500" />
            <span>{t('rent.busy_on_day', { day: fmtDay(day), times: busyParts.map(p => `${hhmm(p.from)}–${sameDay(p.to, day) ? hhmm(p.to) : '24:00'}`).join(', ') })}</span>
          </div>
        )}
        <div ref={slotsRef} className="relative grid grid-cols-4 sm:grid-cols-6 lg:grid-cols-4 gap-1.5 max-h-44 overflow-y-auto pr-0.5">
          {list.map(s => {
            const busy = slotBusy(day, s, kind);
            const disabled = busy || slotDisabled(s, kind);
            const active = s === value;
            return (
              <button key={s} type="button" disabled={disabled} data-active={active}
                onClick={() => {
                  if (kind === 'start') { setStartTime(s); if (sameDay(dayStart, dayEnd) && endTime <= s) setEndTime(SLOTS[Math.min(SLOTS.indexOf(s) + 8, 47)]); }
                  else setEndTime(s);
                  setOpenTime(null);
                }}
                className={`h-9 rounded-xl text-sm tabular transition-colors ${active ? 'bg-brand-500 text-white font-semibold' : busy ? 'bg-rose-50 text-rose-400 line-through dark:bg-rose-400/10 dark:text-rose-300/60' : disabled ? 'text-gray-300 dark:text-gray-600' : 'bg-white dark:bg-white/[0.05] text-gray-800 dark:text-gray-200 hover:bg-brand-50 dark:hover:bg-brand-500/15 border border-gray-200/70 dark:border-transparent'}`}>
                {s}
              </button>
            );
          })}
        </div>
      </div>
    );
  };

  return (
    <div className="fixed inset-0 z-[100] flex items-end sm:items-center justify-center sm:px-4" role="dialog" aria-modal="true" aria-labelledby="rent-title">
      <div className="absolute inset-0 bg-gray-950/60 backdrop-blur-sm animate-fade-in" onClick={onClose}></div>

      <div ref={sheetRef} className="bg-white dark:bg-[#2C3449] w-full max-w-lg lg:max-w-4xl rounded-t-3xl sm:rounded-3xl animate-slide-up shadow-2xl relative border border-gray-200/80 dark:border-white/[0.07] max-h-[92vh] flex flex-col overflow-hidden">
        <div {...handlers} className="sm:hidden absolute top-0 inset-x-0 h-7 z-10 flex justify-center pt-2.5 touch-none" aria-hidden="true"><span className="w-10 h-1 bg-gray-300 dark:bg-white/[0.15] rounded-full" /></div>

        <button onClick={onClose} aria-label={t('ui.close')} className="hidden sm:flex absolute top-4 right-4 w-9 h-9 rounded-full items-center justify-center text-gray-400 hover:text-gray-900 dark:hover:text-white hover:bg-gray-100 dark:hover:bg-white/[0.05] transition-colors z-10">
          <Icons.X size={18} />
        </button>

        <div className="p-5 sm:p-6 pt-7 sm:pt-6 pb-2 overflow-y-auto flex-1 space-y-5 lg:space-y-0 lg:grid lg:grid-cols-2 lg:gap-x-6 lg:gap-y-5 lg:content-start">
          <header className="flex items-center gap-3.5 pr-10 lg:col-span-2">
            <img src={equipment.imageUrl} className="w-14 h-14 rounded-2xl object-cover bg-gray-100 dark:bg-surface shrink-0" alt="" />
            <div className="min-w-0">
              <div className="text-xs font-medium text-gray-500 dark:text-gray-400">{initialData ? t('rent.edit_title') : t('rent.title')}</div>
              <h3 id="rent-title" className="text-lg font-semibold leading-snug truncate">{equipment.name}</h3>
              <div className="text-sm text-gray-500 tabular">{equipment.pricePerHour.toLocaleString('ru-RU')} ₸ {t('rent.per_hour')}</div>
            </div>
          </header>

          {/* 1. Dates */}
          <section>
            <h4 className="text-sm font-semibold mb-2 flex items-center gap-2"><span className="w-5 h-5 rounded-full bg-gray-900 dark:bg-white/10 text-white text-[11px] flex items-center justify-center">1</span>{t('rent.step_dates')}</h4>
            <AvailabilityCalendar equipmentId={equipment.id} requests={existingRequests} excludeId={initialData?.id}
              rangeStart={dayStart} rangeEnd={dayEnd} onSelect={handleSelectDays} />
            <p className="text-xs text-gray-500 dark:text-gray-400 mt-2">{t('rent.range_hint')}</p>
          </section>

          <div className="space-y-5">
          {/* 2. Time */}
          <section>
            <h4 className="text-sm font-semibold mb-2 flex items-center gap-2"><span className="w-5 h-5 rounded-full bg-gray-900 dark:bg-white/10 text-white text-[11px] flex items-center justify-center">2</span>{t('rent.step_time')}</h4>
            <div className="grid grid-cols-2 gap-2">
              {TimeField({ kind: 'start' })}
              {TimeField({ kind: 'end' })}
            </div>
            {openTime && SlotGrid({ kind: openTime })}
          </section>

          {/* 3. Work site */}
          <section>
            <h4 className="text-sm font-semibold mb-2 flex items-center gap-2"><span className="w-5 h-5 rounded-full bg-gray-900 dark:bg-white/10 text-white text-[11px] flex items-center justify-center">3</span>{t('rent.step_site')}</h4>
            <div className="relative">
              <Icons.Pin size={16} className="absolute left-3.5 top-3.5 text-gray-400 pointer-events-none" />
              <textarea id="work-site" name="work-site" rows={2} value={workSite} onChange={e => setWorkSite(e.target.value)}
                placeholder={t('rent.site_placeholder', { city: t('rent.city_default') })}
                aria-invalid={touched && siteMissing || undefined}
                className={`field !h-auto py-3 pl-10 resize-none leading-snug ${touched && siteMissing ? '!border-error focus:!ring-error/15' : ''}`} />
            </div>
            {touched && siteMissing && <p className="mt-1.5 text-xs font-medium text-error">{t('rent.site_required')}</p>}
            {pastSites.length > 0 && !workSite && (
              <div className="mt-2 space-y-1">
                <div className="text-[11px] text-gray-500 dark:text-gray-400">{t('rent.site_recent')}</div>
                {pastSites.slice(0, 3).map(s => (
                  <button key={s} type="button" onClick={() => setWorkSite(s)} className="flex w-full items-center gap-2 text-left text-sm text-gray-700 dark:text-gray-300 rounded-xl px-2 py-1.5 hover:bg-gray-50 dark:hover:bg-white/[0.05]">
                    <Icons.Repeat size={14} className="text-gray-400 shrink-0" /><span className="truncate">{s}</span>
                  </button>
                ))}
              </div>
            )}
          </section>

          {error && (
            <div role="alert" className="flex items-start gap-2 text-error-dark dark:text-red-300 text-sm bg-error/10 border border-error/20 p-3 rounded-xl">
              <Icons.Alert size={16} className="mt-0.5 shrink-0" /><span>{error}</span>
            </div>
          )}
          </div>
        </div>

        {/* Sticky summary + action */}
        <div className="px-5 sm:px-6 pt-3 pb-4 sm:pb-5 bg-white dark:bg-[#2C3449] border-t border-gray-100 dark:border-white/[0.07]" style={{ paddingBottom: 'max(1rem, env(safe-area-inset-bottom))' }}>
          <div className="flex items-end justify-between gap-3 mb-3">
            <div className="min-w-0">
              <div className="text-xs text-gray-500 dark:text-gray-400 truncate">
                {diffMs > 0 ? `${durationLabel()} × ${equipment.pricePerHour.toLocaleString('ru-RU')} ₸` : '—'}
              </div>
              <div className="text-sm text-gray-700 dark:text-gray-300 truncate tabular">
                {fmtDayShort(dayStart)}, {startTime} → {sameDay(dayStart, dayEnd) ? '' : fmtDayShort(dayEnd) + ', '}{endTime}
              </div>
            </div>
            <div className="text-right shrink-0">
              <div className="text-[11px] text-gray-500 dark:text-gray-400">{t('rent.total')}</div>
              <div className="text-2xl font-bold tabular leading-none">{totalPrice.toLocaleString('ru-RU')} ₸</div>
            </div>
          </div>
          <div className="flex gap-3">
            <Button variant="secondary" className="flex-1" size="lg" onClick={onClose}>{t('ui.close')}</Button>
            <Button variant="primary" className="flex-[2]" size="lg" onClick={handleSubmit} disabled={!!error}>
              {initialData ? t('ui.save') : t('rent.book')}
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
};
