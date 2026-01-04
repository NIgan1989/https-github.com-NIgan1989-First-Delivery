import React from 'react';
import { useLanguage } from '../context/LanguageContext';

interface NavBarProps {
  currentView: string;
  onNavigate: (view: string) => void;
  isAdmin: boolean;
}

export const NavBar: React.FC<NavBarProps> = ({ currentView, onNavigate, isAdmin }) => {
  const { t } = useLanguage();
  const isActive = (id: string) => currentView === id;

  const NavItem: React.FC<{ id: string; label: string; icon: React.ReactNode }> = ({ id, label, icon }) => {
    const active = isActive(id);
    
    // Button classes
    const buttonBaseClasses = "relative flex flex-col items-center justify-center flex-1 h-full transition-all group";
    const buttonStateClasses = active 
      ? 'text-brand-yellow-500' 
      : 'text-gray-400 dark:text-gray-500 hover:text-gray-600 dark:hover:text-gray-400';

    // Icon classes
    const iconBaseClasses = "w-6 h-6 transition-transform";
    const iconStateClasses = active 
      ? 'scale-110' 
      : 'scale-100 group-hover:scale-105';

    // Label classes
    const labelBaseClasses = "text-[10px] font-black uppercase tracking-tighter transition-opacity";
    const labelStateClasses = active 
      ? 'opacity-100' 
      : 'opacity-60 group-hover:opacity-100';

    return (
      <button
        onClick={() => onNavigate(id)}
        className={`${buttonBaseClasses} ${buttonStateClasses}`}
      >
        <div className={`p-1.5 rounded-xl transition-all duration-300 ${active ? 'bg-brand-yellow-500 text-brand-dark-900 shadow-glow' : ''}`}>
          {React.cloneElement(icon as React.ReactElement<any>, { 
            className: `${iconBaseClasses} ${active ? 'scale-100' : 'group-hover:scale-110'}` 
          })}
        </div>
        <span className={`${labelBaseClasses} ${labelStateClasses} mt-1`}>
          {label}
        </span>
      </button>
    );
  };

  const Icons = {
    Catalog: <svg fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2.5"><rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/></svg>,
    Calendar: <svg fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2.5"><rect x="3" y="4" width="18" height="16" rx="3"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/></svg>,
    Clipboard: <svg fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2.5"><path d="M16 4h2a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h2"/><rect x="8" y="2" width="8" height="4" rx="1"/></svg>,
    Truck: <svg fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2.5"><path d="M1 3h15v13H1V3zM16 8h4l3 3v5h-7V8z"/><circle cx="5.5" cy="18.5" r="2.5"/><circle cx="18.5" cy="18.5" r="2.5"/></svg>,
    User: <svg fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2.5"><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/></svg>,
    Grid: <svg fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2.5"><path d="M4 6a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2H6a2 2 0 01-2-2V6zM14 6a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2h-2a2 2 0 01-2-2V6zM4 16a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2H6a2 2 0 01-2-2v-2zM14 16a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2h-2a2 2 0 01-2-2v-2z" /></svg>
  };

  const items = isAdmin 
    ? [
        { id: 'my_requests', label: t('nav.requests'), icon: Icons.Clipboard },
        { id: 'admin_equipment', label: t('nav.park'), icon: Icons.Truck },
        { id: 'calendar', label: t('nav.calendar'), icon: Icons.Calendar },
      ]
    : [
        { id: 'catalog', label: t('nav.catalog'), icon: Icons.Catalog },
        { id: 'my_requests', label: t('nav.my_requests'), icon: Icons.Clipboard },
        { id: 'calendar', label: t('nav.calendar'), icon: Icons.Calendar },
      ];

  return (
    <div className="fixed bottom-0 left-0 right-0 glass border-t border-gray-200/50 dark:border-brand-dark-800/50 h-[calc(4.5rem+env(safe-area-inset-bottom))] pb-safe z-50 lg:hidden transition-all duration-300">
      <div className="flex justify-around items-center h-18 max-w-lg mx-auto px-2">
        {items.map((item) => (
          <NavItem key={item.id} id={item.id} label={item.label} icon={item.icon} />
        ))}
        <NavItem id="profile" label={t('nav.profile')} icon={Icons.User} />
      </div>
    </div>
  );
};