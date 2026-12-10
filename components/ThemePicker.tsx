import React from 'react';
import { Theme } from '../lib/theme';
import { Icons } from './Icons';
import { useLanguage } from '../context/LanguageContext';

const OPTIONS: { id: Theme; label: string; canvas: string; card: string; bar: string; split?: boolean }[] = [
  { id: 'light', label: 'theme.light', canvas: '#F4F5F8', card: '#FFFFFF', bar: '#CBD0DB' },
  { id: 'dark', label: 'theme.dark', canvas: '#1C2232', card: '#262E42', bar: '#3D4557' },
  { id: 'system', label: 'theme.system', canvas: '#F4F5F8', card: '#FFFFFF', bar: '#CBD0DB', split: true },
];

/** Theme tiles with a mini preview of the screen. */
export const ThemePicker: React.FC<{ value: Theme; onChange: (t: Theme) => void; compact?: boolean }> = ({ value, onChange, compact }) => {
  const { t } = useLanguage();
  return (
  <div className="grid grid-cols-3 gap-2" role="radiogroup" aria-label={t('ui.theme')}>
    {OPTIONS.map(o => {
      const active = value === o.id;
      return (
        <button
          key={o.id}
          role="radio"
          aria-checked={active}
          aria-label={t(o.label)}
          onClick={() => onChange(o.id)}
          className={`relative rounded-2xl border-2 text-left transition-all ${compact ? 'p-1' : 'p-1.5'} ${active ? 'border-brand-500' : 'border-transparent hover:border-gray-200 dark:hover:border-white/10'}`}
        >
          <span className={`relative block rounded-xl overflow-hidden border border-gray-200 dark:border-white/10 ${compact ? 'h-11' : 'h-20'}`} style={{ background: o.canvas }}>
            {o.split && <span className="absolute inset-y-0 right-0 w-1/2" style={{ background: '#1C2232' }} />}
            <span className="relative block mx-2 mt-2 h-1.5 w-7 rounded-full" style={{ background: o.bar }} />
            <span className="relative block mx-2 mt-1.5 rounded-md shadow-sm" style={{ background: o.card, height: compact ? 14 : 34 }} />
          </span>
          <span className={`flex items-center justify-between gap-1 px-0.5 ${compact ? 'mt-1 text-[11px]' : 'mt-2 text-sm'} font-medium text-gray-900 dark:text-gray-100`}>
            <span className="truncate">{t(o.label)}</span>
            {active && <Icons.CheckCircle size={compact ? 13 : 16} className="text-accent shrink-0" />}
          </span>
        </button>
      );
    })}
  </div>
  );
};
