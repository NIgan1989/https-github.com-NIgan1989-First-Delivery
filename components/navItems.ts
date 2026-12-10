import { Icons } from './Icons';

export interface NavEntry {
  id: string;
  label: string;
  icon: keyof typeof Icons;
}

type Lang = 'ru' | 'kz' | 'en';
const TAB_LABELS: Record<string, Record<Lang, string>> = {
  today: { ru: 'Сегодня', kz: 'Бүгін', en: 'Today' },
  catalog: { ru: 'Техника', kz: 'Техника', en: 'Equipment' },
  reports: { ru: 'Отчёты', kz: 'Есептер', en: 'Reports' },
  rentals: { ru: 'Аренды', kz: 'Жалға алу', en: 'Rentals' },
  requests: { ru: 'Заявки', kz: 'Өтінімдер', en: 'Requests' },
  park: { ru: 'Парк', kz: 'Парк', en: 'Fleet' },
  calendar: { ru: 'Календарь', kz: 'Күнтізбе', en: 'Calendar' },
  profile: { ru: 'Профиль', kz: 'Профиль', en: 'Profile' },
};

/** Main tabs in the active language. */
export const getLocalizedNavItems = (isAdmin: boolean, lang: string): NavEntry[] => {
  const l = (['ru', 'kz', 'en'].includes(lang) ? lang : 'ru') as Lang;
  const keys = isAdmin ? ['today', 'requests', 'park', 'reports', 'profile'] : ['catalog', 'rentals', 'profile'];
  return getNavItems(isAdmin).map((item, i) => ({ ...item, label: TAB_LABELS[keys[i]][l] }));
};

/**
 * Main tabs: bottom tab bar on phones, top pill bar on desktop (Профиль sits behind the avatar there).
 * One job per tab, nothing repeated: partners land straight on the equipment list,
 * admins on «Сегодня» (only what needs doing now).
 */
export const getNavItems = (isAdmin: boolean): NavEntry[] =>
  isAdmin
    ? [
        { id: 'home', label: 'Сегодня', icon: 'Home' },
        { id: 'my_requests', label: 'Заявки', icon: 'Requests' },
        { id: 'admin_equipment', label: 'Парк', icon: 'Truck' },
        { id: 'reports', label: 'Отчёты', icon: 'BarChart' },
        { id: 'profile', label: 'Профиль', icon: 'User' },
      ]
    : [
        { id: 'catalog', label: 'Техника', icon: 'Catalog' },
        { id: 'my_requests', label: 'Аренды', icon: 'Requests' },
        { id: 'profile', label: 'Профиль', icon: 'User' },
      ];

/** Titles for every screen, used by the mobile header and the browser tab. */
export const PAGE_TITLES: Record<string, string> = {
  home: 'Сегодня',
  catalog: 'Техника',
  reports: 'Отчёты',
  my_requests: 'Аренды',
  admin_equipment: 'Парк техники',
  equipment_form: 'Техника',
  calendar: 'Календарь',
  profile: 'Профиль',
  notifications: 'Уведомления',
  settings: 'Настройки',
  support: 'Помощь',
};

/** The screen a role starts on (logo tap, back from inner screens). */
export const startViewFor = (isAdmin: boolean) => (isAdmin ? 'home' : 'catalog');

/** Screens that sit "under" a tab: the tab stays highlighted and the header shows a back button. */
export const PARENT_TAB: Record<string, string> = {
  notifications: 'home',
  settings: 'profile',
  support: 'profile',
  equipment_form: 'admin_equipment',
};

/** Views shown as a segment of a tab (Список | Календарь): the tab stays highlighted, no back button. */
export const TAB_ALIAS: Record<string, string> = { calendar: 'my_requests' };
export const activeTabOf = (view: string) => PARENT_TAB[view] || TAB_ALIAS[view] || view;

export const SUPPORT_PHONE_DISPLAY = '+7 700 171 1701';
export const SUPPORT_PHONE_TEL = 'tel:+77001711701';
export const SUPPORT_WHATSAPP_URL = 'https://wa.me/77001711701';
