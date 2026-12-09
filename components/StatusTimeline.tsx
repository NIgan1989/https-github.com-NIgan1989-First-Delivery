import React from 'react';
import { RentRequest } from '../types';
import { getPhase } from '../lib/rental';
import { useLanguage } from '../context/LanguageContext';
import { Icons } from './Icons';

/** Sent → Approved → In progress → Completed (or Sent → Rejected) */
export const StatusTimeline: React.FC<{ request: RentRequest }> = ({ request }) => {
  const { t } = useLanguage();
  const phase = getPhase(request);
  const rejected = phase === 'REJECTED';
  const steps = rejected
    ? [{ key: 'SENT', label: t('x.st_sent') }, { key: 'REJECTED', label: t('x.st_rejected') }]
    : [
        { key: 'SENT', label: t('x.st_sent') },
        { key: 'APPROVED', label: t('x.st_approved') },
        { key: 'ACTIVE', label: t('x.st_active') },
        { key: 'DONE', label: t('x.st_done') },
      ];
  const current = steps.findIndex(s => s.key === phase);

  return (
    <ol className="flex items-start mt-4" aria-label="Статус заявки">
      {steps.map((s, i) => {
        const done = i < current || (i === current && phase === 'DONE');
        const now = i === current && phase !== 'DONE';
        const isLast = i === steps.length - 1;
        const dot = rejected && i === current
          ? 'bg-error text-white'
          : done ? 'bg-success text-white'
          : now ? 'bg-brand-yellow-500 text-gray-900 ring-4 ring-brand-yellow-500/20'
          : 'bg-gray-200 text-gray-400 dark:bg-white/[0.08] dark:text-gray-500';
        return (
          <li key={s.key} className="flex-1 min-w-0 flex flex-col items-center relative" aria-current={now ? 'step' : undefined}>
            {!isLast && (
              <span className={`absolute top-[9px] left-1/2 w-full h-0.5 ${i < current ? (rejected ? 'bg-error/50' : 'bg-success') : 'bg-gray-200 dark:bg-white/[0.08]'}`} />
            )}
            <span className={`relative z-[1] w-5 h-5 rounded-full flex items-center justify-center ${dot}`}>
              {rejected && i === current ? <Icons.X size={12} strokeWidth={3} /> : done ? <Icons.Check size={12} strokeWidth={3} /> : now ? <span className="w-1.5 h-1.5 rounded-full bg-gray-900" /> : null}
            </span>
            <span className={`mt-1.5 text-[11px] leading-tight text-center px-0.5 ${now || (rejected && i === current) ? 'font-semibold text-gray-900 dark:text-gray-100' : 'text-gray-500 dark:text-gray-400'}`}>{s.label}</span>
          </li>
        );
      })}
    </ol>
  );
};
