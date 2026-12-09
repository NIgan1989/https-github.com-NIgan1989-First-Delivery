import { useEffect, useState } from 'react';

/** Two light looks only: pure white and a soft neutral grey. The dark theme was removed. */
export type Theme = 'white' | 'neutral';

const read = (): Theme => {
  try {
    const t = localStorage.getItem('fd_theme');
    return t === 'neutral' || t === 'dark' ? 'neutral' : 'white';
  } catch { return 'white'; }
};

export const useTheme = () => {
  const [theme, setTheme] = useState<Theme>(read);
  useEffect(() => {
    document.documentElement.classList.toggle('theme-neutral', theme === 'neutral');
    document.documentElement.classList.remove('dark');
    try { localStorage.setItem('fd_theme', theme); } catch {}
  }, [theme]);
  return { theme, setTheme };
};
