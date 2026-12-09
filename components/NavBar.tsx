import React from 'react';
import { useLanguage } from '../context/LanguageContext';
import { Icons } from './Icons';
import { getNavItems } from './navItems';

interface NavBarProps {
  currentView: string;
  onNavigate: (view: string) => void;
  isAdmin: boolean;
}

/** Mobile tab bar (iOS / Material 3 pattern): icon + short label, pill on active. */
export const NavBar: React.FC<NavBarProps> = ({ currentView, onNavigate, isAdmin }) => {
  const { t } = useLanguage();
  const items = getNavItems(isAdmin);

  return (
    <nav
      className="fixed inset-x-0 bottom-0 z-50 lg:hidden px-3 pointer-events-none"
      style={{ paddingBottom: 'max(0.75rem, env(safe-area-inset-bottom))' }}
      aria-label="Main"
    >
      <ul className="pointer-events-auto mx-auto max-w-md flex items-stretch h-16 p-1.5 gap-1 rounded-[22px] glass border border-gray-200/80 dark:border-white/[0.08] shadow-[0_8px_30px_-8px_rgba(0,0,0,0.25)] dark:shadow-[0_8px_30px_-6px_rgba(0,0,0,0.6)]">
        {items.map((item) => {
          const Icon = Icons[item.icon];
          const active = currentView === item.id;
          return (
            <li key={item.id} className="flex-1 min-w-0">
              <button
                onClick={() => onNavigate(item.id)}
                aria-current={active ? 'page' : undefined}
                className={`w-full h-full flex flex-col items-center justify-center gap-0.5 rounded-2xl transition-colors ${
                  active
                    ? 'bg-gray-900 text-white dark:bg-white/[0.08] dark:text-brand-yellow-400'
                    : 'text-gray-500 dark:text-gray-500 hover:text-gray-900 dark:hover:text-gray-200'
                }`}
              >
                <Icon size={20} strokeWidth={active ? 2.1 : 1.8} />
                <span className={`text-[10.5px] leading-tight max-w-full px-1 truncate ${active ? 'font-semibold dark:text-gray-100' : 'font-medium'}`}>
                  {t(item.labelKey)}
                </span>
              </button>
            </li>
          );
        })}
      </ul>
    </nav>
  );
};
