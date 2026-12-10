import React, { useState } from 'react';
import { Button } from '../components/Button';
import { Input } from '../components/Input';
import { LogoMark } from '../components/Logo';
import { Icons } from '../components/Icons';
import { supabase } from '../services/supabase';
import { useLanguage } from '../context/LanguageContext';

interface SetNewPasswordViewProps {
  onDone: () => void;
}

// Shown after the user opens the password-recovery link from the email.
export const SetNewPasswordView: React.FC<SetNewPasswordViewProps> = ({ onDone }) => {
  const { t } = useLanguage();
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [show, setShow] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (password.length < 6) { setError(t('pwd.too_short')); return; }
    if (password !== confirm) { setError(t('pwd.mismatch')); return; }
    setLoading(true);
    try {
      const { error: updError } = await supabase.auth.updateUser({ password });
      if (updError) throw updError;
      setDone(true);
    } catch (err: any) {
      const msg = String(err?.message || '');
      setError(/session|expired|invalid/i.test(msg)
        ? t('pwd.expired')
        : /different from the old/i.test(msg)
          ? t('pwd.same')
          : t('pwd.failed'));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center px-5 py-10 bg-surface-canvas">
      <div className="w-full max-w-[400px] animate-slide-up">
        <div className="mb-8 flex flex-col items-center text-center">
          <LogoMark size={56} />
        </div>
        <header className="mb-8">
          <h2 className="text-3xl font-bold mb-2">{done ? t('pwd.changed') : t('pwd.new')}</h2>
          <p className="text-sm text-gray-500 dark:text-gray-400">
            {done ? t('pwd.changed_sub') : t('pwd.new_sub')}
          </p>
        </header>

        {done ? (
          <Button variant="primary" fullWidth size="lg" onClick={onDone}>{t('pwd.continue')}</Button>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4">
            {error && (
              <div role="alert" className="flex items-start gap-3 bg-error/10 border border-error/20 text-error-dark dark:text-red-400 text-sm p-3.5 rounded-xl">
                <Icons.Alert size={18} className="mt-0.5 shrink-0" />
                <span>{error}</span>
              </div>
            )}
            <Input id="new-password" name="new-password" label={t('pwd.new')} required type={show ? 'text' : 'password'} placeholder={t('ui.min_6')} value={password} autoComplete="new-password" leftIcon={<Icons.Lock size={18} />}
              rightSlot={
                <button type="button" onClick={() => setShow(v => !v)} className="text-gray-400 hover:text-gray-700 dark:hover:text-gray-200 p-1" aria-label={show ? t('ui.hide_password') : t('ui.show_password')}>
                  {show ? <Icons.EyeOff size={18} /> : <Icons.Eye size={18} />}
                </button>
              }
              onChange={e => setPassword(e.target.value)} />
            <Input id="confirm-password" name="confirm-password" label={t('pwd.repeat')} required type={show ? 'text' : 'password'} value={confirm} autoComplete="new-password" leftIcon={<Icons.Lock size={18} />} onChange={e => setConfirm(e.target.value)} />
            <Button type="submit" disabled={loading} variant="primary" fullWidth isLoading={loading} size="lg" className="!mt-6">
              {t('pwd.save')}
            </Button>
          </form>
        )}
      </div>
    </div>
  );
};
