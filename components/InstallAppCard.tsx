import React, { useEffect, useState } from 'react';
import { useLanguage } from '../context/LanguageContext';
import { Icons } from './Icons';
import { Button } from './Button';

const isStandalone = () =>
  window.matchMedia?.('(display-mode: standalone)').matches || (navigator as any).standalone === true;
const isIOS = () => /iphone|ipad|ipod/i.test(navigator.userAgent);

/** Offers "Install app": native prompt on Android/desktop Chrome, instructions on iOS */
export const InstallAppCard: React.FC = () => {
  const { t } = useLanguage();
  const [prompt, setPrompt] = useState<any>((window as any).__fdInstallPrompt || null);
  const [installed, setInstalled] = useState(isStandalone());
  const [showIosHint, setShowIosHint] = useState(false);

  useEffect(() => {
    const ready = () => setPrompt((window as any).__fdInstallPrompt);
    const done = () => setInstalled(true);
    window.addEventListener('fd-install-ready', ready);
    window.addEventListener('appinstalled', done);
    return () => { window.removeEventListener('fd-install-ready', ready); window.removeEventListener('appinstalled', done); };
  }, []);

  if (installed || (!prompt && !isIOS())) return null;

  const install = async () => {
    if (prompt) {
      prompt.prompt();
      const choice = await prompt.userChoice.catch(() => null);
      if (choice?.outcome === 'accepted') setInstalled(true);
      (window as any).__fdInstallPrompt = null;
      setPrompt(null);
    } else {
      setShowIosHint(true);
    }
  };

  return (
    <section className="card mt-4 p-4 sm:p-5 flex items-center gap-4">
      <span className="w-11 h-11 rounded-2xl bg-brand-yellow-500/15 text-accent flex items-center justify-center shrink-0"><Icons.Smartphone size={20} /></span>
      <div className="flex-1 min-w-0">
        <div className="text-sm font-semibold text-gray-900 dark:text-gray-100">{t('x.install_app')}</div>
        <div className="text-xs text-gray-500 dark:text-gray-400">{showIosHint ? t('x.install_ios') : t('x.install_desc')}</div>
      </div>
      {!showIosHint && <Button size="sm" variant="primary" className="h-10 shrink-0" onClick={install} leftIcon={<Icons.Download size={16} />}>{t('x.install_app').split(' ')[0]}</Button>}
    </section>
  );
};
