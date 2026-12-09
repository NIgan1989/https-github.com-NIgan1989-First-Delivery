import { Icons } from './Icons';

export interface NavEntry {
  id: string;
  label: string;
  icon: keyof typeof Icons;
}

/** Main tabs: bottom tab bar on phones, top pill bar on desktop. */
export const getNavItems = (isAdmin: boolean): NavEntry[] =>
  isAdmin
    ? [
        { id: 'home', label: 'Обзор', icon: 'Home' },
        { id: 'my_requests', label: 'Заявки', icon: 'Requests' },
        { id: 'admin_equipment', label: 'Парк', icon: 'Truck' },
        { id: 'calendar', label: 'Календарь', icon: 'Calendar' },
        { id: 'profile', label: 'Профиль', icon: 'User' },
      ]
    : [
        { id: 'home', label: 'Главная', icon: 'Home' },
        { id: 'catalog', label: 'Каталог', icon: 'Catalog' },
        { id: 'my_requests', label: 'Аренды', icon: 'Requests' },
        { id: 'calendar', label: 'Календарь', icon: 'Calendar' },
        { id: 'profile', label: 'Профиль', icon: 'User' },
      ];

/** Titles for every screen, used by the mobile header and the browser tab. */
export const PAGE_TITLES: Record<string, string> = {
  home: 'Главная',
  catalog: 'Каталог',
  my_requests: 'Аренды',
  admin_equipment: 'Парк техники',
  equipment_form: 'Техника',
  calendar: 'Календарь',
  profile: 'Профиль',
  notifications: 'Уведомления',
  favorites: 'Избранное',
  settings: 'Настройки',
  support: 'Помощь',
};

/** Screens that sit "under" a tab: the tab stays highlighted and the header shows a back button. */
export const PARENT_TAB: Record<string, string> = {
  notifications: 'home',
  favorites: 'profile',
  settings: 'profile',
  support: 'profile',
  equipment_form: 'admin_equipment',
};

export const SUPPORT_PHONE_DISPLAY = '+7 700 171 1701';
export const SUPPORT_PHONE_TEL = 'tel:+77001711701';
export const SUPPORT_WHATSAPP_URL = 'https://wa.me/77001711701';
