import React from 'react';
import { User } from '../types';
import { Icons, WhatsAppIcon } from './Icons';
import { Avatar } from './Avatar';
import { ThemePicker } from './ThemePicker';
import { Theme } from '../lib/theme';
import { useLanguage } from '../context/LanguageContext';
import { SUPPORT_WHATSAPP_URL } from './navItems';

interface Props {
  user: User;
  isAdmin: boolean;
  onNavigate: (view: string) => void;
  onLogout: () => void;
  theme: Theme;
  onThemeChange: (t: Theme) => void;
}

/** Desktop account dropdown: who I am, shortcuts, look & language, sign out. */
export const AccountMenu: React.FC<Props> = ({ user, isAdmin, onNavigate, onLogout, theme, onThemeChange }) => {
  const { language, setLanguage } = useLanguage();
  const row = 'w-full h-10 px-3 rounded-xl flex items-center gap-3 text-sm text-gray-700 hover:bg-gray-100 transition-colors';
  return (
    <div role="menu" className="rounded-3xl bg-white border border-gray-200 shadow-raised p-2">
      <button onClick={() => onNavigate('profile')} className="w-full flex items-center gap-3 p-2 rounded-2xl hover:bg-gray-50 text-left">
        <Avatar user={user} size={40} />
        <span className="min-w-0">
          <span className="block text-sm font-semibold text-gray-900 truncate">{user.name}</span>
          <span className="block text-xs text-gray-500 truncate">{isAdmin ? 'Администратор' : user.companyName || 'Партнёр'}</span>
        </span>
      </button>
      <div className="h-px bg-gray-100 my-1.5" />
      <button role="menuitem" className={row} onClick={() => onNavigate('profile')}><Icons.User size={18} className="text-gray-400" />Профиль</button>
      {!isAdmin && <button role="menuitem" className={row} onClick={() => onNavigate('favorites')}><Icons.Heart size={18} className="text-gray-400" />Избранное</button>}
      <button role="menuitem" className={row} onClick={() => onNavigate('settings')}><Icons.Settings size={18} className="text-gray-400" />Настройки</button>
      <button role="menuitem" className={row} onClick={() => onNavigate('support')}><Icons.Help size={18} className="text-gray-400" />Помощь</button>
      <a role="menuitem" className={row} href={SUPPORT_WHATSAPP_URL} target="_blank" rel="noopener noreferrer"><WhatsAppIcon size={18} />Написать в WhatsApp</a>
      <div className="h-px bg-gray-100 my-1.5" />
      <div className="px-2 pt-1 pb-2">
        <p className="text-[11px] font-semibold uppercase tracking-wide text-gray-400 mb-1.5 px-1">Тема</p>
        <ThemePicker value={theme} onChange={onThemeChange} compact />
        <div className="segmented w-full mt-2" role="group" aria-label="Language">
          {(['ru', 'kz', 'en'] as const).map(l => (
            <button key={l} onClick={() => setLanguage(l)} aria-pressed={language === l} className={`segmented-item flex-1 justify-center uppercase text-xs ${language === l ? 'segmented-item-active' : ''}`}>{l}</button>
          ))}
        </div>
      </div>
      <div className="h-px bg-gray-100 my-1.5" />
      <button role="menuitem" className={`${row} !text-error hover:!bg-error/5`} onClick={onLogout}><Icons.Logout size={18} />Выйти</button>
    </div>
  );
};
