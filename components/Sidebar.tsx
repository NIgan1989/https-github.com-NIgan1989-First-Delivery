
import React from 'react';
import { User, UserRole } from '../types';
import { Tooltip } from './Tooltip';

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
  const isActive = (id: string) => currentView === id;

  const NavItem: React.FC<{ id: string; label: string; icon: React.ReactNode }> = ({ id, label, icon }) => (
    <button
      onClick={() => onNavigate(id)}
      className={`group flex items-center gap-4 px-5 py-4 w-full rounded-2xl transition-all duration-300 mb-2 ${
        isActive(id) 
          ? 'bg-brand-yellow text-brand-dark shadow-xl shadow-brand-yellow/10' 
          : 'text-gray-500 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-800 hover:text-gray-900 dark:hover:text-white'
      }`}
    >
      <div className={`transition-transform duration-300 ${isActive(id) ? 'scale-110' : 'group-hover:scale-110'}`}>
        {React.cloneElement(icon as React.ReactElement<any>, { 
          className: `w-6 h-6` 
        })}
      </div>
      <span className="font-black text-sm uppercase tracking-widest">{label}</span>
      {isActive(id) && <div className="ml-auto w-2 h-2 bg-brand-dark rounded-full"></div>}
    </button>
  );

  const Icons = {
    Catalog: <svg fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2.5"><rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/></svg>,
    Calendar: <svg fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2.5"><rect x="3" y="4" width="18" height="16" rx="3"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/></svg>,
    Clipboard: <svg fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2.5"><path d="M16 4h2a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h2"/><rect x="8" y="2" width="8" height="4" rx="1"/></svg>,
    Truck: <svg fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2.5"><path d="M1 3h15v13H1V3zM16 8h4l3 3v5h-7V8z"/><circle cx="5.5" cy="18.5" r="2.5"/><circle cx="18.5" cy="18.5" r="2.5"/></svg>,
    User: <svg fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2.5"><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/></svg>,
    Logout: <svg fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2.5"><path d="M9 21H5a2 2 0 01-2-2V5a2 2 0 012-2h4"/><polyline points="16 17 21 12 16 7"/><line x1="21" y1="12" x2="9" y2="12"/></svg>
  };

  const navItems = isAdmin 
    ? [
        { id: 'admin_dashboard', label: 'Заявки', icon: Icons.Clipboard },
        { id: 'admin_equipment', label: 'Парк Техники', icon: Icons.Truck },
        { id: 'calendar', label: 'Календарь', icon: Icons.Calendar },
      ]
    : [
        { id: 'catalog', label: 'Каталог', icon: Icons.Catalog },
        { id: 'my_requests', label: 'Мои Аренды', icon: Icons.Clipboard },
        { id: 'calendar', label: 'Календарь', icon: Icons.Calendar },
      ];

  return (
    <div className="hidden lg:flex flex-col fixed left-0 top-0 bottom-0 w-[280px] bg-white dark:bg-gray-900 border-r border-gray-200 dark:border-gray-800 p-6 z-50 transition-colors duration-300">
      <div 
        className="flex items-center gap-4 mb-12 cursor-pointer group" 
        onClick={() => onNavigate(isAdmin ? 'admin_dashboard' : 'catalog')}
      >
        <div className="bg-brand-yellow w-12 h-12 rounded-2xl flex items-center justify-center text-brand-dark font-black text-lg border-2 border-yellow-400 group-hover:scale-105 transition-transform">FD</div>
        <div>
          <h1 className="text-xl font-black text-gray-900 dark:text-white leading-tight">First Delivery</h1>
          <p className="text-[10px] font-bold text-gray-400 dark:text-gray-500 uppercase tracking-[0.2em]">Machinery</p>
        </div>
      </div>

      <nav className="flex-1">
        <p className="text-[10px] font-black text-gray-400 dark:text-gray-600 uppercase tracking-widest mb-6 px-5">Навигация</p>
        {navItems.map((item) => (
          <NavItem key={item.id} id={item.id} label={item.label} icon={item.icon} />
        ))}
        <NavItem id="profile" label="Профиль" icon={Icons.User} />
      </nav>

      {/* Admin Contact Block */}
      <div className="mb-4 px-2">
           <a href="https://wa.me/77001711701" target="_blank" rel="noopener noreferrer" className="flex items-center gap-3 p-3 rounded-2xl bg-gray-50 dark:bg-gray-800 border border-gray-100 dark:border-gray-700 hover:border-brand-yellow/50 transition-all group">
              <div className="w-8 h-8 rounded-full bg-green-500/10 text-green-600 flex items-center justify-center group-hover:bg-green-500 group-hover:text-white transition-colors">
                 {/* WhatsApp Icon */}
                 <svg xmlns="http://www.w3.org/2000/svg" className="w-4 h-4" fill="currentColor" viewBox="0 0 24 24">
                   <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413Z"/>
                 </svg>
              </div>
              <div>
                 <p className="text-[9px] font-black text-gray-400 uppercase tracking-widest">WhatsApp</p>
                 <p className="text-xs font-bold text-gray-900 dark:text-white group-hover:text-brand-yellow transition-colors whitespace-nowrap">+7 700 171 1701</p>
              </div>
           </a>
      </div>

      <div className="mt-auto border-t border-gray-200 dark:border-gray-800 pt-6">
        {/* Theme Toggle */}
        <Tooltip content={isDarkMode ? 'Включить светлую тему' : 'Включить темную тему'} position="top">
            <button 
              onClick={onToggleTheme}
              className="flex items-center gap-4 px-5 py-3 w-full rounded-2xl text-gray-500 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-800 transition-all font-bold text-xs uppercase tracking-widest mb-4"
            >
              <div className="w-5 h-5 flex items-center justify-center text-lg">
                 {isDarkMode ? '☀️' : '🌙'}
              </div>
              <span>{isDarkMode ? 'Светлая тема' : 'Темная тема'}</span>
            </button>
        </Tooltip>

        <div className="flex items-center gap-3 mb-6 px-2">
           <div className="w-9 h-9 rounded-xl overflow-hidden bg-gray-100 dark:bg-gray-800 border border-gray-200 dark:border-gray-700">
             {user.avatarUrl ? (
               <img src={user.avatarUrl} className="w-full h-full object-cover" alt="" />
             ) : (
               <div className="w-full h-full flex items-center justify-center text-gray-500 font-bold text-xs">{user.name[0]}</div>
             )}
           </div>
           <div className="min-w-0">
             <p className="text-xs font-bold text-gray-900 dark:text-white truncate">{user.name}</p>
             <p className="text-[9px] font-bold text-brand-yellow/90 uppercase tracking-wider">{isAdmin ? 'Админ' : 'Партнер'}</p>
           </div>
        </div>

        <Tooltip content="Выйти из аккаунта" position="top">
            <button 
              onClick={onLogout}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-xl text-red-500 hover:bg-red-50 hover:dark:bg-red-500/10 transition-all font-black text-[10px] uppercase tracking-widest border border-red-200 dark:border-red-500/20 w-full justify-center"
            >
              {React.cloneElement(Icons.Logout as React.ReactElement<any>, { className: 'w-4 h-4' })}
              <span>Выйти</span>
            </button>
        </Tooltip>
      </div>
    </div>
  );
};
