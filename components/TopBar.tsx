import React, { useEffect, useRef, useState } from 'react';
import { User } from '../types';
import { LogoMark } from './Logo';
import { Icons } from './Icons';
import { Avatar } from './Avatar';
import { getLocalizedNavItems, activeTabOf } from './navItems';
import { useLanguage } from '../context/LanguageContext';
import { AccountMenu } from './AccountMenu';
import { Theme } from '../lib/theme';

interface TopBarProps {
  user: User;
  isAdmin: boolean;
  currentView: string;
  onNavigate: (view: string) => void;
  onOpenSearch: () => void;
  unread: number;
  onPrimaryAction: () => void;
  onLogout: () => void;
  theme: Theme;
  onThemeChange: (t: Theme) => void;
}

/** Desktop navigation: one floating bar instead of a sidebar (pill tabs, search, inbox, account menu). */
export const TopBar: React.FC<TopBarProps> = ({ user, isAdmin, currentView, onNavigate, onOpenSearch, unread, onPrimaryAction, onLogout, theme, onThemeChange }) => {
  const { language, t } = useLanguage();
  // Profile lives behind the avatar on desktop, so it is not repeated as a tab
  const items = getLocalizedNavItems(isAdmin, language).filter(i => i.id !== 'profile');
  const activeTab = activeTabOf(currentView);
  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!menuOpen) return;
    const close = (e: MouseEvent) => { if (!menuRef.current?.contains(e.target as Node)) setMenuOpen(false); };
    const esc = (e: KeyboardEvent) => { if (e.key === 'Escape') setMenuOpen(false); };
    document.addEventListener('mousedown', close);
    document.addEventListener('keydown', esc);
    return () => { document.removeEventListener('mousedown', close); document.removeEventListener('keydown', esc); };
  }, [menuOpen]);

  const iconBtn = 'relative w-10 h-10 rounded-full flex items-center justify-center text-gray-600 hover:text-gray-900 hover:bg-gray-900/[0.05] transition-colors';

  return (
    <header className="hidden lg:block sticky top-0 z-50 px-6 pt-4 pb-2">
      <div className="max-w-7xl mx-auto h-16 pl-3 pr-2 flex items-center gap-4 rounded-[22px] glass border border-gray-200/80 shadow-[0_8px_30px_-12px_rgba(16,24,40,0.18)]">
        <button className="flex items-center gap-2.5 shrink-0 pr-2" onClick={() => onNavigate('home')} aria-label="First Delivery">
          <LogoMark size={34} />
          <span className="text-[16px] font-extrabold tracking-[-0.03em] text-gray-900 hidden xl:inline">
            First<span className="font-medium"> Delivery</span>
          </span>
        </button>

        <nav aria-label="Main" className="flex-1 flex justify-center">
          <ul className="flex items-center gap-1 p-1 rounded-full bg-gray-900/[0.04] border border-gray-900/[0.04]">
            {items.map(item => {
              const Icon = Icons[item.icon];
              const active = activeTab === item.id;
              return (
                <li key={item.id}>
                  <button
                    onClick={() => onNavigate(item.id)}
                    aria-current={active ? 'page' : undefined}
                    className={`h-10 px-4 rounded-full inline-flex items-center gap-2 text-sm font-medium transition-all ${
                      active ? 'bg-white text-gray-900 shadow-[0_1px_3px_rgba(16,24,40,0.12)]' : 'text-gray-500 hover:text-gray-900'
                    }`}
                  >
                    <Icon size={18} strokeWidth={active ? 2.1 : 1.8} className={active ? 'text-accent' : ''} />
                    {item.label}
                  </button>
                </li>
              );
            })}
          </ul>
        </nav>

        <div className="flex items-center gap-1 shrink-0">
          <button onClick={onOpenSearch} className="h-10 pl-3 pr-2 rounded-full inline-flex items-center gap-2 text-sm text-gray-500 hover:text-gray-900 bg-gray-900/[0.04] hover:bg-gray-900/[0.07] transition-colors" aria-label={t('ui.search')}>
            <Icons.Search size={17} />
            <span className="hidden xl:inline">{t('ui.search')}</span>
            <kbd className="hidden xl:inline-flex h-6 px-1.5 items-center rounded-md bg-white border border-gray-200 text-[11px] font-medium text-gray-500">⌘K</kbd>
          </button>
          <button onClick={() => onNavigate('notifications')} className={iconBtn} aria-label={unread ? t('ui.notifications_new', { n: unread }) : t('page.notifications')}>
            <Icons.Bell size={20} />
            {unread > 0 && (
              <span className="absolute -top-0.5 -right-0.5 min-w-[18px] h-[18px] px-1 rounded-full bg-error text-white text-[10px] font-bold flex items-center justify-center ring-2 ring-white">
                {unread > 9 ? '9+' : unread}
              </span>
            )}
          </button>
          <button onClick={onPrimaryAction} className="h-10 px-4 ml-1 rounded-full inline-flex items-center gap-1.5 text-sm font-semibold bg-brand-500 text-white hover:bg-brand-600 shadow-glow transition-colors">
            <Icons.Plus size={17} strokeWidth={2.2} />
            {isAdmin ? t('ui.add_equipment') : t('ui.rent')}
          </button>
          <div className="relative ml-1" ref={menuRef}>
            <button onClick={() => setMenuOpen(v => !v)} className={`flex items-center gap-1 p-1 rounded-full hover:bg-gray-900/[0.05] ${currentView === 'profile' || currentView === 'settings' || currentView === 'support' ? 'ring-2 ring-brand-500' : ''}`} aria-haspopup="menu" aria-expanded={menuOpen} aria-label={t('ui.account')} title={t('ui.profile_settings')}>
              <Avatar user={user} size={34} />
              <Icons.ChevronDown size={14} className={`text-gray-400 transition-transform ${menuOpen ? 'rotate-180' : ''}`} />
            </button>
            {menuOpen && (
              <div className="absolute right-0 top-full mt-2 w-[300px] animate-fade-in">
                <AccountMenu
                  user={user}
                  isAdmin={isAdmin}
                  onNavigate={(v) => { setMenuOpen(false); onNavigate(v); }}
                  onLogout={onLogout}
                  theme={theme}
                  onThemeChange={onThemeChange}
                />
              </div>
            )}
          </div>
        </div>
      </div>
    </header>
  );
};
