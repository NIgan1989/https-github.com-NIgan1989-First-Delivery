import { Icons } from './Icons';

export interface NavEntry {
  id: string;
  labelKey: string;
  icon: keyof typeof Icons;
}

export const getNavItems = (isAdmin: boolean): NavEntry[] =>
  isAdmin
    ? [
        { id: 'my_requests', labelKey: 'nav.requests', icon: 'Requests' },
        { id: 'admin_equipment', labelKey: 'nav.park', icon: 'Truck' },
        { id: 'calendar', labelKey: 'nav.calendar', icon: 'Calendar' },
        { id: 'profile', labelKey: 'nav.profile', icon: 'User' },
      ]
    : [
        { id: 'catalog', labelKey: 'nav.catalog', icon: 'Catalog' },
        { id: 'my_requests', labelKey: 'nav.my_requests', icon: 'Requests' },
        { id: 'calendar', labelKey: 'nav.calendar', icon: 'Calendar' },
        { id: 'profile', labelKey: 'nav.profile', icon: 'User' },
      ];

export const SUPPORT_PHONE_DISPLAY = '+7 700 171 1701';
export const SUPPORT_WHATSAPP_URL = 'https://wa.me/77001711701';
