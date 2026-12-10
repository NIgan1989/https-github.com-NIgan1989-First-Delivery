import type { User } from '../types';

/**
 * Companies of our group. A user counts as a group employee when the company
 * in their profile is one of these (legal form, quotes and case ignored) or
 * their e-mail domain is listed in `domains`. Anyone with another company is
 * treated as an external partner.
 */
export interface GroupCompany {
  name: string;
  domains?: string[];
  aliases?: string[];
}

export const GROUP_COMPANIES: GroupCompany[] = [
  { name: 'AVC Production', aliases: ['АВС Продакшн', 'AVC Prod'] },
  { name: 'AVC Group', aliases: ['АВС Групп', 'АВС Груп'] },
  { name: 'EON Energo', aliases: ['ЕОН Энерго', 'Эон Энерго', 'EON Energy'] },
  { name: 'VS Service', aliases: ['ВС Сервис', 'VS Servis'] },
  { name: 'First Delivery', aliases: ['First Delivery Machinery', 'Ферст Деливери', 'Фёрст Деливери'] },
];

const LEGAL_FORMS = /(?<![\p{L}\p{N}])(тоо|ао|ип|жшс|ақ|llp|llc|jsc|ltd|inc|too)(?![\p{L}\p{N}])\.?/giu;

/** «ТОО "First Delivery"» → "first delivery" */
export const normalizeCompany = (s: string): string =>
  s
    .toLowerCase()
    .replace(/ё/g, 'е')
    .replace(/["'«»“”„`]/g, ' ')
    .replace(LEGAL_FORMS, ' ')
    .replace(/[^\p{L}\p{N}]+/gu, ' ')
    .trim();

const domainOf = (email?: string) => (email?.split('@')[1] || '').trim().toLowerCase();

export type GroupMatch = { company: GroupCompany; by: 'email' | 'company' };

export const findGroupCompany = (
  user: Pick<User, 'email' | 'companyName'> | null | undefined,
  list: GroupCompany[] = GROUP_COMPANIES
): GroupMatch | null => {
  if (!user) return null;
  const domain = domainOf(user.email);
  if (domain) {
    const byMail = list.find(c => c.domains?.some(d => domain === d.toLowerCase() || domain.endsWith('.' + d.toLowerCase())));
    if (byMail) return { company: byMail, by: 'email' };
  }
  const typed = normalizeCompany(user.companyName || '');
  if (typed) {
    const byName = list.find(c => [c.name, ...(c.aliases || [])].some(n => normalizeCompany(n) === typed));
    if (byName) return { company: byName, by: 'company' };
  }
  return null;
};

export const isGroupEmployee = (user: Pick<User, 'email' | 'companyName'> | null | undefined) => !!findGroupCompany(user);
