import React from 'react';
import { Icons } from './Icons';
import { getLocalizedNavItems, PARENT_TAB } from './navItems';
import { useLanguage } from '../context/LanguageContext';
import { haptic } from '../lib/mobile';

interface NavBarProps {
  currentView: string;
  onNavigate: (view: string) => void;
  isAdmin: boolean;
  badges?: Record<string, number>;
}

/**
 * Phone tab bar: a floating capsule. The active tab grows into a dark pill with its label,
 * the others stay icon-only (pattern used by Qantas, Thumbtack, Slack on Mobbin).
 */
export const NavBar: React.FC<NavBarProps> = ({ currentView, onNavigate, isAdmin, badges = {} }) => {
  const { language } = useLanguage();
  const items = getLocalizedNavItems(isAdmin, language);
  const activeTab = PARENT_TAB[currentView] || currentView;

  return (
    <nav
      className="fixed inset-x-0 bottom-0 z-50 lg:hidden px-4 pointer-events-none"
      style={{ paddingBottom: 'max(0.75rem, env(safe-area-inset-bottom))' }}
      aria-label="Main"
    >
      <ul className="pointer-events-auto mx-auto max-w-md flex items-center h-[60px] p-1.5 gap-1 rounded-full glass border border-gray-200/80 shadow-[0_10px_30px_-10px_rgba(16,24,40,0.30)]">
        {items.map((item) => {
          const Icon = Icons[item.icon];
          const active = activeTab === item.id;
          const badge = badges[item.id] || 0;
          return (
            <li key={item.id} className={`min-w-0 transition-[flex-grow] duration-300 ease-out ${active ? 'flex-[2.2]' : 'flex-1'}`}>
              <button
                onClick={() => { haptic(6); onNavigate(item.id); }}
                aria-current={active ? 'page' : undefined}
                aria-label={item.label}
                className={`relative w-full h-12 flex items-center justify-center gap-1.5 rounded-full transition-colors duration-200 ${
                  active ? 'bg-gray-900 text-white' : 'text-gray-500 active:bg-gray-900/[0.06]'
                }`}
              >
                <Icon size={21} strokeWidth={active ? 2.1 : 1.8} className={active ? 'text-brand-yellow-400' : ''} />
                {active && <span className="text-[13px] font-semibold truncate animate-fade-in">{item.label}</span>}
                {badge > 0 && !active && (
                  <span className="absolute top-1.5 left-1/2 ml-1.5 min-w-[16px] h-4 px-1 rounded-full bg-error text-white text-[9.5px] font-bold flex items-center justify-center ring-2 ring-white">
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
