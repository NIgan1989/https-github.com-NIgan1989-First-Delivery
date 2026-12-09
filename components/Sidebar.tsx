import React from 'react';
import { User } from '../types';
import { useLanguage } from '../context/LanguageContext';
import { Logo } from './Logo';
import { Icons, WhatsAppIcon } from './Icons';
import { getNavItems, SUPPORT_PHONE_DISPLAY, SUPPORT_WHATSAPP_URL } from './navItems';

interface SidebarProps {
  currentView: string;
  onNavigate: (view: string) => void;
  isAdmin: boolean;
  user: User;
  onLogout: () => void;
  isDarkMode: boolean;
  onToggleTheme: () => void;
}

export const Sidebar: React.FC<SidebarProps> = ({ currentView, onNavigate, isAdmin, user, onLogout, isDarkMode, onToggleTheme }) => {
  const { language, setLanguage, t } = useLanguage();
  const items = getNavItems(isAdmin);

  return (
    <aside className="hidden lg:flex flex-col fixed inset-y-0 left-0 w-[264px] bg-white dark:bg-gray-900 border-r border-gray-200/80 dark:border-gray-800 z-50">
      {/* Brand */}
      <button
        className="h-[72px] px-5 flex items-center text-left border-b border-gray-100 dark:border-gray-800/80"
        onClick={() => onNavigate(isAdmin ? 'my_requests' : 'catalog')}
        aria-label="First Delivery"
      >
        <Logo size={36} showTagline tagline={t('nav.machinery')} />
      </button>

      {/* Navigation */}
      <nav className="flex-1 overflow-y-auto no-scrollbar px-3 py-5" aria-label="Main">
        <ul className="space-y-1">
          {items.map((item) => {
            const Icon = Icons[item.icon];
            const active = currentView === item.id;
            return (
              <li key={item.id}>
                <button
                  onClick={() => onNavigate(item.id)}
                  aria-current={active ? 'page' : undefined}
                  className={`relative w-full flex items-center gap-3 h-11 px-3 rounded-xl text-sm font-medium transition-colors ${
                    active
                      ? 'bg-gray-100 text-gray-900 dark:bg-gray-800 dark:text-white'
                      : 'text-gray-500 hover:text-gray-900 hover:bg-gray-50 dark:text-gray-400 dark:hover:text-white dark:hover:bg-gray-800/60'
                  }`}
                >
                  {active && <span className="absolute left-0 top-2.5 bottom-2.5 w-[3px] rounded-r-full bg-brand-yellow-500" />}
                  <Icon size={20} className={active ? 'text-gray-900 dark:text-brand-yellow-500' : ''} />
                  <span>{t(item.labelKey)}</span>
                </button>
              </li>
            );
          })}
        </ul>
      </nav>

      <div className="px-3 pb-4 space-y-3">
        {/* Support */}
        <a
          href={SUPPORT_WHATSAPP_URL}
          target="_blank"
          rel="noopener noreferrer"
          className="flex items-center gap-3 p-3 rounded-2xl border border-gray-200/80 dark:border-gray-800 hover:border-success/40 hover:bg-success/5 transition-colors group"
        >
          <span className="w-9 h-9 rounded-xl bg-success/10 text-success flex items-center justify-center">
            <WhatsAppIcon size={18} />
          </span>
          <span className="min-w-0">
            <span className="block text-xs text-gray-500 dark:text-gray-400">Поддержка в WhatsApp</span>
            <span className="block text-sm font-semibold text-gray-900 dark:text-white tabular">{SUPPORT_PHONE_DISPLAY}</span>
          </span>
        </a>

        {/* Preferences */}
        <div className="flex items-center gap-2">
          <div className="segmented flex-1" role="group" aria-label="Language">
            {(['ru', 'kz', 'en'] as const).map((lang) => (
              <button
                key={lang}
                onClick={() => setLanguage(lang)}
                aria-pressed={language === lang}
                className={`segmented-item flex-1 justify-center uppercase text-xs ${language === lang ? 'segmented-item-active' : ''}`}
              >
                {lang}
              </button>
            ))}
          </div>
          <button
            onClick={onToggleTheme}
            className="w-10 h-10 rounded-xl border border-gray-200/80 dark:border-gray-700/60 bg-gray-100 dark:bg-gray-800 flex items-center justify-center text-gray-600 dark:text-gray-300 hover:text-gray-900 dark:hover:text-white transition-colors"
            aria-label={isDarkMode ? t('nav.light_mode') : t('nav.dark_mode')}
            title={isDarkMode ? t('nav.light_mode') : t('nav.dark_mode')}
          >
            {isDarkMode ? <Icons.Sun size={18} /> : <Icons.Moon size={18} />}
          </button>
        </div>

        {/* Account */}
        <div className="flex items-center gap-3 p-2 rounded-2xl hover:bg-gray-50 dark:hover:bg-gray-800/60 transition-colors">
          <button onClick={() => onNavigate('profile')} className="flex items-center gap-3 min-w-0 flex-1 text-left">
            <Avatar user={user} size={36} />
            <span className="min-w-0">
              <span className="block text-sm font-semibold text-gray-900 dark:text-white truncate">{user.name}</span>
              <span className="block text-xs text-gray-500 dark:text-gray-400 truncate">
                {isAdmin ? t('profile.role_admin') : t('profile.role_partner')}
              </span>
            </span>
          </button>
          <button
            onClick={onLogout}
            className="w-9 h-9 rounded-xl flex items-center justify-center text-gray-400 hover:text-error hover:bg-error/10 transition-colors"
            aria-label={t('nav.logout')}
            title={t('nav.logout')}
          >
            <Icons.Logout size={18} />
          </button>
        </div>
      </div>
    </aside>
  );
};

export const Avatar: React.FC<{ user: Pick<User, 'name' | 'avatarUrl'>; size?: number; className?: string }> = ({ user, size = 36, className = '' }) => (
  <span
    className={`inline-flex items-center justify-center rounded-full overflow-hidden bg-brand-yellow-100 text-brand-yellow-800 dark:bg-brand-yellow-500/15 dark:text-brand-yellow-400 font-semibold shrink-0 ${className}`}
    style={{ width: size, height: size, fontSize: Math.round(size * 0.4) }}
  >
    {user.avatarUrl ? (
      <img src={user.avatarUrl} className="w-full h-full object-cover" alt="" />
    ) : (
      (user.name || '?').trim().charAt(0).toUpperCase()
    )}
  </span>
);
