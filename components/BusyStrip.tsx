import React from 'react';
import { RentRequest } from '../types';
import { busyDays } from '../lib/rental';
import { useLanguage } from '../context/LanguageContext';

/** 14 small day cells: green = free, red = has an approved booking */
export const BusyStrip: React.FC<{ equipmentId: string; requests: RentRequest[]; days?: number }> = ({ equipmentId, requests, days = 14 }) => {
  const { t, language } = useLanguage();
  const locale = language === 'en' ? 'en-US' : language === 'kz' ? 'kk-KZ' : 'ru-RU';
  const cells = busyDays(equipmentId, requests, days);
  return (
    <div>
      <div className="flex items-center justify-between mb-2">
        <span className="text-xs font-medium text-gray-500 dark:text-gray-400">{t('x.busy_days')}</span>
        <span className="flex items-center gap-3 text-[11px] text-gray-500 dark:text-gray-400">
          <span className="inline-flex items-center gap-1"><span className="w-2 h-2 rounded-full bg-success" />{t('x.free')}</span>
          <span className="inline-flex items-center gap-1"><span className="w-2 h-2 rounded-full bg-error" />{t('x.busy')}</span>
        </span>
      </div>
      <div className="grid gap-1" style={{ gridTemplateColumns: `repeat(${days}, minmax(0, 1fr))` }}>
        {cells.map(({ date, busy }, i) => (
          <div key={i} className="flex flex-col items-center gap-1" title={`${date.toLocaleDateString(locale, { day: 'numeric', month: 'short' })}: ${busy ? t('x.busy') : t('x.free')}`}>
            <span className={`w-full h-7 rounded-md ${busy ? 'bg-error/80' : 'bg-success/25 dark:bg-success/30'}`} />
            <span className={`text-[10px] tabular ${date.getDay() === 0 || date.getDay() === 6 ? 'text-gray-400' : 'text-gray-500 dark:text-gray-400'}`}>{date.getDate()}</span>
          </div>
        ))}
      </div>
    </div>
  );
};
