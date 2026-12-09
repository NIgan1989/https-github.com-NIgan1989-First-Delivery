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
      className="fixed bottom-0 inset-x-0 z-50 lg:hidden glass border-t border-gray-200/80 dark:border-gray-800 pb-safe"
      aria-label="Main"
    >
      <ul className="flex justify-around items-stretch h-16 max-w-lg mx-auto px-2">
        {items.map((item) => {
          const Icon = Icons[item.icon];
          const active = currentView === item.id;
          return (
            <li key={item.id} className="flex-1">
              <button
                onClick={() => onNavigate(item.id)}
                aria-current={active ? 'page' : undefined}
                className={`w-full h-full flex flex-col items-center justify-center gap-1 transition-colors ${
                  active ? 'text-gray-900 dark:text-white' : 'text-gray-400 dark:text-gray-500'
                }`}
              >
                <span
                  className={`flex items-center justify-center w-14 h-8 rounded-full transition-colors ${
                    active ? 'bg-brand-yellow-500 text-gray-900' : ''
                  }`}
                >
                  <Icon size={20} strokeWidth={active ? 2.1 : 1.8} />
                </span>
                <span className={`text-[11px] leading-none ${active ? 'font-semibold' : 'font-medium'} max-w-[5.5rem] truncate`}>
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
