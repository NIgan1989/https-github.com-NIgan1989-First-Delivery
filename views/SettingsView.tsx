import React from 'react';
import { Theme } from '../lib/theme';
import { ThemePicker } from '../components/ThemePicker';
import { InstallAppCard } from '../components/InstallAppCard';
import { Icons } from '../components/Icons';
import { useLanguage } from '../context/LanguageContext';

interface Props {
  theme: Theme;
  onThemeChange: (t: Theme) => void;
  onLogout: () => void;
}

const LANGS = [
  { id: 'ru', label: 'Русский' },
  { id: 'kz', label: 'Қазақша' },
  { id: 'en', label: 'English' },
] as const;

export const SettingsView: React.FC<Props> = ({ theme, onThemeChange, onLogout }) => {
  const { language, setLanguage, t } = useLanguage();
  const head = 'text-[13px] font-semibold uppercase tracking-wide text-gray-400 mb-2 px-1 mt-6';
  return (
    <div className="max-w-2xl mx-auto">
      <header className="page-header !mb-2">
        <div>
          <h1 className="page-title">{t('page.settings')}</h1>
          <p className="page-subtitle">{t('settings.subtitle')}</p>
        </div>
      </header>

      <h2 className={head}>{t('settings.look')}</h2>
      <div className="card p-3"><ThemePicker value={theme} onChange={onThemeChange} /></div>

      <h2 className={head}>{t('settings.language')}</h2>
      <div className="card overflow-hidden divide-y divide-gray-100" role="radiogroup" aria-label="Language">
        {LANGS.map(l => (
          <button key={l.id} role="radio" aria-checked={language === l.id} onClick={() => setLanguage(l.id)} className="w-full h-12 px-4 flex items-center justify-between text-[15px] text-gray-900 hover:bg-gray-50">
            {l.label}
            {language === l.id && <Icons.Check size={18} strokeWidth={2.4} className="text-accent" />}
          </button>
        ))}
      </div>

      <h2 className={head}>{t('settings.app')}</h2>
      <InstallAppCard />
      <div className="card overflow-hidden divide-y divide-gray-100 mt-3">
        <div className="h-12 px-4 flex items-center justify-between text-[15px]"><span className="text-gray-900">{t('settings.version')}</span><span className="text-gray-500 tabular">{localStorage.getItem('app_version') || '—'}</span></div>
        <button onClick={() => window.location.reload()} className="w-full h-12 px-4 flex items-center justify-between text-[15px] text-gray-900 hover:bg-gray-50">
          {t('settings.update')} <Icons.Repeat size={17} className="text-gray-400" />
        </button>
      </div>

      <button onClick={onLogout} className="mt-6 w-full h-12 rounded-2xl bg-white border border-gray-200 text-error font-medium text-[15px] inline-flex items-center justify-center gap-2 hover:bg-error/5">
        <Icons.Logout size={18} /> {t('settings.logout')}
      </button>
    </div>
  );
};
