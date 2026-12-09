import React from 'react';
import { Theme } from '../lib/theme';
import { Icons } from './Icons';

const OPTIONS: { id: Theme; label: string; canvas: string; card: string }[] = [
  { id: 'white', label: 'Белая', canvas: '#F4F5F8', card: '#FFFFFF' },
  { id: 'neutral', label: 'Нейтральная', canvas: '#E2E3E7', card: '#FFFFFF' },
];

/** Two theme tiles with a mini preview of the screen. */
export const ThemePicker: React.FC<{ value: Theme; onChange: (t: Theme) => void; compact?: boolean }> = ({ value, onChange, compact }) => (
  <div className="grid grid-cols-2 gap-2" role="radiogroup" aria-label="Тема">
    {OPTIONS.map(o => {
      const active = value === o.id;
      return (
        <button
          key={o.id}
          role="radio"
          aria-checked={active}
          onClick={() => onChange(o.id)}
          className={`relative rounded-2xl border-2 text-left transition-all ${compact ? 'p-1.5' : 'p-2'} ${active ? 'border-brand-yellow-500' : 'border-transparent hover:border-gray-200'}`}
        >
          <span className={`block rounded-xl overflow-hidden border border-gray-200 ${compact ? 'h-12' : 'h-20'}`} style={{ background: o.canvas }}>
            <span className="block mx-2 mt-2 h-2 w-8 rounded-full bg-gray-300/80" />
            <span className="block mx-2 mt-1.5 rounded-md shadow-sm" style={{ background: o.card, height: compact ? 18 : 34 }} />
          </span>
          <span className={`flex items-center justify-between gap-1 px-1 ${compact ? 'mt-1 text-xs' : 'mt-2 text-sm'} font-medium text-gray-900`}>
            {o.label}
            {active && <Icons.CheckCircle size={compact ? 14 : 16} className="text-accent" />}
          </span>
        </button>
      );
    })}
  </div>
);
