import React from 'react';
import { Icons } from './Icons';
import { getLocalizedNavItems, activeTabOf } from './navItems';
import { useLanguage } from '../context/LanguageContext';
import { haptic } from '../lib/mobile';

interface NavBarProps {
  currentView: string;
  onNavigate: (view: string) => void;
  isAdmin: boolean;
  badges?: Record<string, number>;
}

/** Phone tab bar docked to the bottom edge: icon + label on every tab, active tab tinted (iOS / Material 3). */
export const NavBar: React.FC<NavBarProps> = ({ currentView, onNavigate, isAdmin, badges = {} }) => {
  const { language } = useLanguage();
  const items = getLocalizedNavItems(isAdmin, language);
  const activeTab = activeTabOf(currentView);

  return (
    <nav
      className="fixed inset-x-0 bottom-0 z-50 lg:hidden glass border-t border-gray-200/80 dark:border-white/[0.08]"
      style={{ paddingBottom: 'max(0px, calc(env(safe-area-inset-bottom) - 10px))' }}
      aria-label="Main"
    >
      <ul className="mx-auto max-w-md flex items-stretch h-[58px] px-2">
        {items.map((item) => {
          const Icon = Icons[item.icon];
          const active = activeTab === item.id;
          const badge = badges[item.id] || 0;
          return (
            <li key={item.id} className="flex-1 min-w-0">
              <button
                onClick={() => { haptic(6); onNavigate(item.id); }}
                aria-current={active ? 'page' : undefined}
                aria-label={item.label}
                className={`relative w-full h-full flex flex-col items-center justify-center gap-1 transition-colors ${
                  active ? 'text-brand-600 dark:text-brand-300' : 'text-gray-500 dark:text-gray-400 active:text-gray-900'
                }`}
              >
                <span className={`flex items-center justify-center w-14 h-7 rounded-full transition-colors ${active ? 'bg-brand-500/[0.12] dark:bg-brand-400/[0.16]' : ''}`}>
                  <Icon size={21} strokeWidth={active ? 2.2 : 1.8} />
                </span>
                <span className={`text-[11px] leading-none truncate max-w-full px-1 ${active ? 'font-semibold' : 'font-medium'}`}>{item.label}</span>
                {badge > 0 && (
                  <span className="absolute top-1 left-1/2 ml-2 min-w-[16px] h-4 px-1 rounded-full bg-error text-white text-[9.5px] font-bold flex items-center justify-center ring-2 ring-white dark:ring-[#151A27]">
                    {badge > 9 ? '9+' : badge}
                  </span>
                )}
              </button>
            </li>
          );
        })}
      </ul>
    </nav>
  );
};
