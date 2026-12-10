import { useEffect, useState } from 'react';

/** Light, dark (deep slate-navy, not black) or follow the device. */
export type Theme = 'light' | 'dark' | 'system';

const read = (): Theme => {
  try {
    const t = localStorage.getItem('fd_theme');
    return t === 'dark' || t === 'system' ? t : 'light';
  } catch { return 'light'; }
};

const prefersDark = () => typeof window !== 'undefined' && window.matchMedia?.('(prefers-color-scheme: dark)').matches;

const apply = (t: Theme) => {
  const dark = t === 'dark' || (t === 'system' && prefersDark());
  const root = document.documentElement;
  root.classList.toggle('dark', dark);
  root.classList.remove('theme-neutral');
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', dark ? '#1C2232' : '#F4F5F8');
};

export const useTheme = () => {
  const [theme, setTheme] = useState<Theme>(read);
  useEffect(() => {
    apply(theme);
    try { localStorage.setItem('fd_theme', theme); } catch {}
    if (theme !== 'system') return;
    const mq = window.matchMedia('(prefers-color-scheme: dark)');
    const on = () => apply('system');
    mq.addEventListener?.('change', on);
    return () => mq.removeEventListener?.('change', on);
  }, [theme]);
  return { theme, setTheme };
};
