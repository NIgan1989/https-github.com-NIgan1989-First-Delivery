import React from 'react';
import { User } from '../types';
import { useLanguage } from '../context/LanguageContext';
import { LogoMark } from './Logo';
import { Icons, WhatsAppIcon } from './Icons';
import { Avatar } from './Sidebar';
import { SUPPORT_WHATSAPP_URL } from './navItems';

interface MobileHeaderProps {
  user: User;
  isAdmin: boolean;
  isDarkMode: boolean;
  onToggleTheme: () => void;
  onNavigate: (view: string) => void;
}

export const MobileHeader: React.FC<MobileHeaderProps> = ({ user, isAdmin, isDarkMode, onToggleTheme, onNavigate }) => {
  const { t } = useLanguage();
  const iconBtn =
    'w-10 h-10 rounded-full flex items-center justify-center text-gray-600 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-white/[0.05] transition-colors';

  return (
    <header className="lg:hidden shrink-0 sticky top-0 z-40 glass border-b border-gray-200/80 dark:border-white/[0.07]" style={{ paddingTop: 'env(safe-area-inset-top)' }}>
      <div className="px-4 h-14 flex items-center justify-between">
        <button
          className="flex items-center gap-2.5"
          onClick={() => onNavigate(isAdmin ? 'my_requests' : 'catalog')}
          aria-label="First Delivery"
        >
          <LogoMark size={32} />
          <span className="text-[17px] font-extrabold tracking-[-0.03em] text-gray-900 dark:text-gray-100">
            First<span className="font-medium"> Delivery</span>
          </span>
        </button>

        <div className="flex items-center gap-1">
          <a href={SUPPORT_WHATSAPP_URL} target="_blank" rel="noopener noreferrer" className={`${iconBtn} !text-success dark:!text-emerald-400`} aria-label="WhatsApp">
            <WhatsAppIcon size={20} />
          </a>
          <button onClick={onToggleTheme} className={iconBtn} aria-label={isDarkMode ? t('nav.light_mode') : t('nav.dark_mode')}>
            {isDarkMode ? <Icons.Sun size={20} /> : <Icons.Moon size={20} />}
          </button>
          <button onClick={() => onNavigate('profile')} className="ml-1" aria-label={t('nav.profile')}>
            <Avatar user={user} size={32} />
          </button>
        </div>
      </div>
    </header>
  );
};
