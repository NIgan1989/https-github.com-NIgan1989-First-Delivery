
import React, { useState, useEffect } from 'react';
import { RequestStatus } from '../types';
import { useLanguage } from '../context/LanguageContext';

interface RentalTimerProps {
  startDate: string;
  endDate: string;
  status: RequestStatus;
}

export const RentalTimer: React.FC<RentalTimerProps> = ({ startDate, endDate, status }) => {
  const { t, locale } = useLanguage();
  const [now, setNow] = useState(new Date());

  useEffect(() => {
    const timer = setInterval(() => setNow(new Date()), 60000); // Обновление каждую минуту
    return () => clearInterval(timer);
  }, []);

  if (status !== RequestStatus.APPROVED) return null;

  const start = new Date(startDate).getTime();
  const end = new Date(endDate).getTime();
  const current = now.getTime();

  // Если аренда еще не началась
  if (current < start) {
    const startDateObj = new Date(startDate);
    const dateStr = startDateObj.toLocaleDateString(locale);
    const timeStr = startDateObj.toLocaleTimeString(locale, { hour: '2-digit', minute: '2-digit' });

    return (
      <div className="mt-4 flex items-center gap-2 bg-sky-50 dark:bg-sky-500/10 px-3 py-2 rounded-xl text-sky-700 dark:text-sky-300">
        <p className="text-xs font-medium m-0 text-inherit">
          {t('timer.starts', { date: dateStr, time: timeStr })}
        </p>
      </div>
    );
  }

  const totalDuration = end - start;
  const elapsed = current - start;
  const percentage = Math.min(100, Math.max(0, (elapsed / totalDuration) * 100));
  const timeLeft = end - current;

  // Форматирование оставшегося времени
  const formatTimeLeft = (ms: number) => {
    if (ms <= 0) return t('timer.time_up');
    const days = Math.floor(ms / (1000 * 60 * 60 * 24));
    const hours = Math.floor((ms % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60));
    const minutes = Math.floor((ms % (1000 * 60 * 60)) / (1000 * 60));

    if (days > 0) return t('timer.left_d', { d: days, h: hours });
    if (hours > 0) return t('timer.left_h', { h: hours, m: minutes });
    return t('timer.left_m', { m: minutes });
  };

  const isExpired = percentage >= 100;
  
  // Определение цвета в зависимости от времени (Зеленый -> Желтый -> Красный)
  let progressColor = "bg-success";
  if (percentage > 75) progressColor = "bg-orange-500";
  if (percentage > 90) progressColor = "bg-red-500";
  if (isExpired) progressColor = "bg-gray-500";

  return (
    <div className="mt-4 p-3 rounded-2xl bg-gray-50 dark:bg-white/[0.03]">
      <div className="flex justify-between items-center mb-2 text-xs">
        <span className="inline-flex items-center gap-1.5 text-gray-500 dark:text-gray-400">
          {!isExpired && <span className="w-1.5 h-1.5 rounded-full bg-success animate-pulse" />}
          {isExpired ? t('timer.finished') : t('timer.running')}
        </span>
        <span className={`font-semibold tabular ${isExpired ? 'text-error' : 'text-gray-900 dark:text-gray-100'}`}>
          {formatTimeLeft(timeLeft)}
        </span>
      </div>
      <div
        className="h-1.5 w-full bg-gray-200 dark:bg-white/[0.08] rounded-full overflow-hidden"
        role="progressbar"
        aria-valuenow={Math.round(percentage)}
        aria-valuemin={0}
        aria-valuemax={100}
      >
        <div className={`h-full ${progressColor} rounded-full transition-all duration-1000 ease-out`} style={{ width: `${percentage}%` }} />
      </div>
    </div>
  );
};
