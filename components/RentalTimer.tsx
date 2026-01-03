
import React, { useState, useEffect } from 'react';
import { RequestStatus } from '../types';

interface RentalTimerProps {
  startDate: string;
  endDate: string;
  status: RequestStatus;
}

export const RentalTimer: React.FC<RentalTimerProps> = ({ startDate, endDate, status }) => {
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
    const dateStr = startDateObj.toLocaleDateString('ru-RU');
    const timeStr = startDateObj.toLocaleTimeString('ru-RU', { hour: '2-digit', minute: '2-digit' });

    return (
      <div className="mt-3 bg-blue-50 dark:bg-blue-900/20 px-3 py-2 rounded-xl border border-blue-100 dark:border-blue-900/30">
        <p className="text-[10px] font-bold text-blue-500 uppercase tracking-wider text-center">
          Аренда начнется {dateStr} в {timeStr}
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
    if (ms <= 0) return "Время вышло";
    const days = Math.floor(ms / (1000 * 60 * 60 * 24));
    const hours = Math.floor((ms % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60));
    const minutes = Math.floor((ms % (1000 * 60 * 60)) / (1000 * 60));

    if (days > 0) return `${days}д ${hours}ч осталось`;
    if (hours > 0) return `${hours}ч ${minutes}м осталось`;
    return `${minutes}м осталось`;
  };

  const isExpired = percentage >= 100;
  
  // Определение цвета в зависимости от времени (Зеленый -> Желтый -> Красный)
  let progressColor = "bg-green-500";
  if (percentage > 75) progressColor = "bg-orange-500";
  if (percentage > 90) progressColor = "bg-red-500";
  if (isExpired) progressColor = "bg-gray-500";

  return (
    <div className="mt-4">
      <div className="flex justify-between items-end mb-1.5">
        <span className="text-[10px] font-black uppercase tracking-widest text-gray-400 dark:text-gray-500">
          {isExpired ? 'Аренда завершена' : 'Статус аренды'}
        </span>
        <span className={`text-[10px] font-bold uppercase tracking-wider ${isExpired ? 'text-red-500' : 'text-gray-900 dark:text-white'}`}>
          {formatTimeLeft(timeLeft)}
        </span>
      </div>
      
      <div className="h-2.5 w-full bg-gray-100 dark:bg-gray-700 rounded-full overflow-hidden relative">
        {/* Background stripe pattern for visual flair */}
        <div className="absolute inset-0 opacity-30 bg-[linear-gradient(45deg,rgba(0,0,0,0.1)_25%,transparent_25%,transparent_50%,rgba(0,0,0,0.1)_50%,rgba(0,0,0,0.1)_75%,transparent_75%,transparent)] bg-[length:10px_10px]"></div>
        
        <div 
          className={`h-full ${progressColor} rounded-full transition-all duration-1000 ease-out relative`}
          style={{ width: `${percentage}%` }}
        >
          {/* Animated shine effect */}
          {!isExpired && (
             <div className="absolute top-0 left-0 bottom-0 right-0 bg-gradient-to-r from-transparent via-white/30 to-transparent animate-[shimmer_2s_infinite] w-full -skew-x-12"></div>
          )}
        </div>
      </div>
      
      {!isExpired && (
        <div className="flex justify-between mt-1">
           <span className="text-[9px] font-bold text-gray-400">{percentage.toFixed(0)}%</span>
        </div>
      )}
    </div>
  );
};
