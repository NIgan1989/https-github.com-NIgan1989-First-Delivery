import React from 'react';
import { User } from '../types';
import { LogoMark } from './Logo';
import { Icons } from './Icons';
import { Avatar } from './Avatar';
import { PARENT_TAB } from './navItems';

interface MobileHeaderProps {
  user: User;
  currentView: string;
  onNavigate: (view: string) => void;
  onBack: () => void;
  onOpenSearch: () => void;
  unread: number;
}

/**
 * Phone header. Tabs: logo + search, inbox and avatar.
 * Inner screens (notifications, settings…): back chevron + centred title, iOS style.
 */
export const MobileHeader: React.FC<MobileHeaderProps> = ({ user, currentView, onNavigate, onBack, onOpenSearch, unread }) => {
  const inner = !!PARENT_TAB[currentView];
  const iconBtn = 'relative w-10 h-10 rounded-full flex items-center justify-center text-gray-700 active:bg-gray-900/[0.06] transition-colors';

  return (
    <header className="lg:hidden shrink-0 sticky top-0 z-40 glass border-b border-gray-200/70" style={{ paddingTop: 'env(safe-area-inset-top)' }}>
      <div className="px-2 h-14 grid grid-cols-[1fr_auto_1fr] items-center">
        {inner ? (
          <button onClick={onBack} className="justify-self-start h-10 pl-1 pr-3 rounded-full inline-flex items-center gap-0.5 text-[15px] font-medium text-gray-900 active:bg-gray-900/[0.06]" aria-label="Назад">
            <Icons.ChevronLeft size={24} /> Назад
          </button>
        ) : (
          <button className="justify-self-start flex items-center gap-2 pl-2" onClick={() => onNavigate('home')} aria-label="First Delivery">
            <LogoMark size={30} />
            <span className="text-[16px] font-extrabold tracking-[-0.03em] text-gray-900">
              First<span className="font-medium"> Delivery</span>
            </span>
          </button>
        )}
        {/* Inner screens show a large title in the page itself, so the bar stays clean */}
        <span aria-hidden="true" />
        <div className="justify-self-end flex items-center">
          {!inner && (
            <button onClick={onOpenSearch} className={iconBtn} aria-label="Поиск">
              <Icons.Search size={20} />
            </button>
          )}
          {currentView !== 'notifications' && (
            <button onClick={() => onNavigate('notifications')} className={iconBtn} aria-label={`Уведомления${unread ? `: ${unread} новых` : ''}`}>
              <Icons.Bell size={20} />
              {unread > 0 && (
                <span className="absolute top-1 right-1 min-w-[17px] h-[17px] px-1 rounded-full bg-error text-white text-[10px] font-bold flex items-center justify-center ring-2 ring-white">
                  {unread > 9 ? '9+' : unread}
                </span>
              )}
            </button>
          )}
          {!inner && (
            <button onClick={() => onNavigate('profile')} className="ml-1 mr-1" aria-label="Профиль">
              <Avatar user={user} size={32} />
            </button>
          )}
        </div>
      </div>
    </header>
  );
};
