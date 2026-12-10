import React, { useState } from 'react';
import { Button } from './Button';
import { Input } from './Input';
import { Icons } from './Icons';
import { Equipment, EquipmentType, RentRequest } from '../types';
import { BusyStrip } from './BusyStrip';
import { useBackToClose, useDragToClose } from '../lib/mobile';
import { useLanguage } from '../context/LanguageContext';

interface RentModalProps {
  equipment: Equipment;
  existingRequests?: RentRequest[]; // New prop
  onClose: () => void;
  initialData?: RentRequest;
  onSubmit: (startDate: Date, endDate: Date, totalPrice: number, details: string) => void;
}

export const RentModal: React.FC<RentModalProps> = ({ equipment, existingRequests = [], onClose, onSubmit, initialData }) => {
  const { t, locale } = useLanguage();
  const toInputString = (date: Date) => {
    const pad = (n: number) => n < 10 ? '0' + n : n;
    return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
  };

  const [startStr, setStartStr] = useState<string>(toInputString(initialData ? new Date(initialData.startDate) : new Date(new Date().setHours(new Date().getHours() + 1, 0, 0, 0))));
  const [endStr, setEndStr] = useState<string>(toInputString(initialData ? new Date(initialData.endDate) : new Date(new Date().setHours(new Date().getHours() + 5, 0, 0, 0))));

  const startDate = new Date(startStr);
  const endDate = new Date(endStr);
  
  // Validation Logic
  const getOverlapError = () => {
    const relevantRequests = existingRequests.filter(req => 
        req.equipmentId === equipment.id && 
        req.status === 'APPROVED' && 
        req.id !== initialData?.id
    );

    const overlap = relevantRequests.find(req => {
        const reqStart = new Date(req.startDate);
        const reqEnd = new Date(req.endDate);
        return startDate < reqEnd && endDate > reqStart;
    });

    if (overlap) {
        const options: Intl.DateTimeFormatOptions = { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' };
        return t('rent.overlap', { from: new Date(overlap.startDate).toLocaleDateString(locale, options), to: new Date(overlap.endDate).toLocaleDateString(locale, options) });
    }
    return null;
  };

  const overlapError = getOverlapError();
  const diffMs = endDate.getTime() - startDate.getTime();
  const hoursCount = diffMs > 0 ? Math.ceil(diffMs / (1000 * 60 * 60)) : 0;
  const totalPrice = hoursCount * equipment.pricePerHour;

  const handleSubmit = () => {
    if (diffMs <= 0) {
      alert(t('rent.end_after_start'));
      return;
    }
    if (overlapError) {
        alert(t('rent.busy_time'));
        return;
    }
    const options: Intl.DateTimeFormatOptions = { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' };
    const details = t('rent.details', { h: hoursCount, from: startDate.toLocaleDateString(locale, options), to: endDate.toLocaleDateString(locale, options) });
    onSubmit(startDate, endDate, totalPrice, details);
  };

  const isAvailable = equipment.isAvailable;
  const isEditable = true; // Always allow booking attempt (backend/logic should validate dates)
  const isDark = false;

  useBackToClose(onClose);
  const { sheetRef, handlers } = useDragToClose(onClose);

  // Close on Escape (accessibility)
  React.useEffect(() => {
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose(); };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  return (
    <div className="fixed inset-0 z-[100] flex items-end sm:items-center justify-center sm:px-4" role="dialog" aria-modal="true" aria-labelledby="rent-title">
      <div className="absolute inset-0 bg-gray-950/60 backdrop-blur-sm animate-fade-in" onClick={onClose}></div>

      <div ref={sheetRef} className="bg-white dark:bg-[#2C3449] w-full max-w-lg rounded-t-3xl sm:rounded-3xl animate-slide-up shadow-2xl relative border border-gray-200/80 dark:border-white/[0.07] max-h-[92vh] flex flex-col overflow-hidden">
        <div {...handlers} className="sm:hidden absolute top-0 inset-x-0 h-7 z-10 flex justify-center pt-2.5 touch-none" aria-hidden="true"><span className="w-10 h-1 bg-gray-300 dark:bg-white/[0.15] rounded-full" /></div>

        <button onClick={onClose} aria-label={t('ui.close')} className="absolute top-4 right-4 w-9 h-9 rounded-full flex items-center justify-center text-gray-400 hover:text-gray-900 dark:hover:text-white hover:bg-gray-100 dark:hover:bg-white/[0.05] transition-colors z-10">
          <Icons.X size={18} />
        </button>

        <div className="p-5 sm:p-6 pt-7 sm:pt-6 pb-0 overflow-y-auto flex-1">
          <header className="flex items-center gap-4 mb-5 pr-10">
            <img src={equipment.imageUrl} className={`w-20 h-20 rounded-2xl object-cover bg-gray-100 dark:bg-surface shrink-0 ${!isAvailable && !initialData ? 'grayscale' : ''}`} alt="" />
            <div className="min-w-0">
              <h3 id="rent-title" className="text-lg font-semibold leading-snug mb-1">{equipment.name}</h3>
              <div className="flex items-baseline gap-1.5">
                <span className="text-xl font-bold text-gray-900 dark:text-gray-100 tabular">{equipment.pricePerHour.toLocaleString('ru-RU')} ₸</span>
                <span className="text-sm text-gray-500">{t('rent.per_hour')}</span>
              </div>
              {!isAvailable && (
                <span className="badge badge-warning mt-2 h-auto min-h-6 py-1 whitespace-normal leading-snug"><Icons.Alert size={12} className="shrink-0" />{t('rent.busy_now')}</span>
              )}
            </div>
          </header>

          {equipment.description && (
            <p className="text-sm text-gray-600 dark:text-gray-400 mb-4 line-clamp-3">{equipment.description}</p>
          )}
          {equipment.aiSummary && (
            <div className="mb-5 p-3.5 rounded-2xl bg-violet-50 dark:bg-violet-500/10 border border-violet-100 dark:border-violet-500/20">
              <div className="flex items-center gap-1.5 text-xs font-semibold text-violet-700 dark:text-violet-300 mb-1"><Icons.Sparkles size={14} />{t('catalog.ai_advice')}</div>
              <p className="text-xs text-violet-900/80 dark:text-violet-200/80 m-0">{equipment.aiSummary}</p>
            </div>
          )}

          <div className="mb-5"><BusyStrip equipmentId={equipment.id} requests={existingRequests} /></div>

          {isEditable && (
            <>
              {/* Quick duration presets: set the end time from the start in one tap */}
              <div className="flex gap-2 overflow-x-auto no-scrollbar -mx-5 px-5 sm:mx-0 sm:px-0 mb-3" role="group" aria-label={t('rent.duration')}>
                {[{ h: 4, l: t('rent.p4') }, { h: 8, l: t('rent.p8') }, { h: 24, l: t('rent.p24') }, { h: 72, l: t('rent.p72') }, { h: 168, l: t('rent.p168') }].map(p => {
                  const active = !isNaN(startDate.getTime()) && Math.round(diffMs / 3600000) === p.h;
                  return (
                    <button key={p.h} type="button"
                      onClick={() => { const s = isNaN(startDate.getTime()) ? new Date() : startDate; setEndStr(toInputString(new Date(s.getTime() + p.h * 3600000))); }}
                      className={`chip shrink-0 ${active ? 'chip-active' : 'chip-idle'}`}>{p.l}</button>
                  );
                })}
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mb-4">
                <Input id="start-date" name="start-date" label={t('rent.start')} type="datetime-local" value={startStr} onChange={(e) => setStartStr(e.target.value)} style={{ colorScheme: isDark ? 'dark' : 'light' }} />
                <Input id="end-date" name="end-date" label={t('rent.end')} type="datetime-local" value={endStr} onChange={(e) => setEndStr(e.target.value)} style={{ colorScheme: isDark ? 'dark' : 'light' }} />
                {overlapError && (
                  <div role="alert" className="sm:col-span-2 flex items-start gap-2 text-error-dark dark:text-red-400 text-sm bg-error/10 border border-error/20 p-3 rounded-xl">
                    <Icons.Alert size={16} className="mt-0.5 shrink-0" />
                    <span>{overlapError}</span>
                  </div>
                )}
              </div>

              <div className="rounded-2xl bg-gray-50 dark:bg-white/[0.04] p-4 mb-5">
                <div className="flex justify-between items-center text-sm">
                  <span className="text-gray-500 dark:text-gray-400">{t('rent.duration')}</span>
                  <span className={`font-medium tabular ${diffMs <= 0 ? 'text-error' : 'text-gray-900 dark:text-gray-100'}`}>{hoursCount} {t('ui.hours_short')} × {equipment.pricePerHour.toLocaleString('ru-RU')} ₸</span>
                </div>
                <div className="h-px bg-gray-200 dark:bg-white/[0.08] my-3"></div>
                <div className="flex justify-between items-baseline">
                  <span className="text-sm font-medium text-gray-900 dark:text-gray-100">{t('rent.total')}</span>
                  <span className="text-2xl font-bold text-gray-900 dark:text-gray-100 tabular">{totalPrice.toLocaleString('ru-RU')} ₸</span>
                </div>
              </div>
            </>
          )}
        </div>

        <div className="p-4 sm:p-5 bg-white dark:bg-[#2C3449] border-t border-gray-100 dark:border-white/[0.07] flex gap-3" style={{ paddingBottom: 'max(1rem, env(safe-area-inset-bottom))' }}>
          <Button variant="secondary" className="flex-1" size="lg" onClick={onClose}>{t('ui.close')}</Button>
          {isEditable && (
            <Button variant="primary" className="flex-[2]" size="lg" onClick={handleSubmit} disabled={diffMs <= 0 || !!overlapError}>
              {initialData ? t('ui.save') : t('rent.book')}
            </Button>
          )}
        </div>
      </div>
    </div>
  );
};
