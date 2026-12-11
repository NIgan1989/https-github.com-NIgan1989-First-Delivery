import React, { useState, useEffect } from 'react';
import { Button } from '../components/Button';
import { Input } from '../components/Input';
import { UserRole } from '../types';
import { supabase, signInWithRest } from '../services/supabase';
import { Logo, LogoMark } from '../components/Logo';
import { Icons } from '../components/Icons';
import { SUPPORT_WHATSAPP_URL } from '../components/navItems';
import { useLanguage } from '../context/LanguageContext';
import { CompanyPicker } from '../components/CompanyPicker';

const ADMIN_EMAILS = [
  'aidar.karabalayev@firstdelivery.kz',
  'maxat.iskaliyev@gmail.com',
  'dulat280489@gmail.com',
  'denis.burtsev@firstdelivery.kz'
];

export const LoginView: React.FC = () => {
  const { t, language, setLanguage } = useLanguage();
  const [isSignUp, setIsSignUp] = useState(false);
  const [isReset, setIsReset] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [rememberMe, setRememberMe] = useState(false);

  // Form states
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [name, setName] = useState('');
  const [companyName, setCompanyName] = useState('');

  const [showPassword, setShowPassword] = useState(false);

  useEffect(() => {
    const savedEmail = localStorage.getItem('fd_saved_email');
    if (savedEmail) {
      setEmail(savedEmail);
      setRememberMe(true);
    }
  }, []);

  const [connectionStatus, setConnectionStatus] = useState<string | null>(null);

  const handleResetRequest = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    setSuccessMessage(null);
    try {
      const { error: resetError } = await supabase.auth.resetPasswordForEmail(email.trim(), {
        redirectTo: window.location.origin,
      });
      if (resetError) throw resetError;
      setSuccessMessage(t('login.reset_sent'));
    } catch (err: any) {
      const msg = String(err?.message || '');
      setError(/rate limit|seconds/i.test(msg)
        ? t('login.rate_limit')
        : t('login.reset_failed'));
    } finally {
      setLoading(false);
    }
  };

  const handleAuth = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    setSuccessMessage(null);

    try {
      if (isSignUp) {
        const { data: authData, error: authError } = await supabase.auth.signUp({
          email,
          password,
          options: {
            data: {
              name: name || t('ui.user'),
              company_name: companyName || t('login.private_person'),
            }
          }
        });

        if (authError) {
           if (authError.message.includes("User already registered")) {
              setError(t('login.exists'));
              return;
           }
           throw authError;
        }

        if (authData.user) {
          if (!authData.session) {
            setSuccessMessage(t('login.registered'));
            setIsSignUp(false);
          }
        }
      } else {
        // Try standard login with a shorter timeout
        const timeoutPromise = new Promise((_, reject) => {
          setTimeout(() => reject(new Error("Standard login timeout")), 15000);
        });

        const signInPromise = supabase.auth.signInWithPassword({ email, password });
        
        try {
            const result = await Promise.race([signInPromise, timeoutPromise]) as any;
            if (result.error) throw result.error;
        } catch (err: any) {
             console.warn("Standard login failed, attempting auto-fix and retry...", err);
             
             // AUTO-FIX: Clear auth tokens and retry via REST
             // We can't know the exact key ID easily, so we clear anything starting with 'sb-'
             Object.keys(localStorage).forEach(key => {
                 if(key.startsWith('sb-')) localStorage.removeItem(key);
             });
             
             // Retry with REST which is stateless/cleaner
             try {
                await signInWithRest(email, password);
             } catch (restErr: any) {
                 if (restErr.message.includes("Email not confirmed")) {
                    throw new Error(t('login.not_confirmed'));
                 }
                 throw restErr;
             }
        }

        if (rememberMe) {
          localStorage.setItem('fd_saved_email', email);
        } else {
          localStorage.removeItem('fd_saved_email');
        }
      }
    } catch (err: any) {
      setError(err.message || t('login.auth_error'));
    } finally {
      setTimeout(() => {
          setLoading(false);
      }, 500);
    }
  };

  const inputIcon = (Icon: React.FC<any>) => <Icon size={18} />;

  return (
    <div className="min-h-screen flex bg-surface-canvas">
      {/* Brand panel (desktop) */}
      <aside className="hidden lg:flex lg:w-[46%] xl:w-1/2 relative overflow-hidden bg-gray-950 text-white">
        {/* Cobalt glow */}
        <div className="absolute -top-40 -right-40 w-[520px] h-[520px] rounded-full bg-brand-500/30 blur-3xl" />
        <div className="absolute -bottom-48 -left-32 w-[420px] h-[420px] rounded-full bg-brand-mint/10 blur-3xl" />
        <div
          className="absolute inset-0 opacity-[0.06]"
          style={{ backgroundImage: 'linear-gradient(#fff 1px, transparent 1px), linear-gradient(90deg, #fff 1px, transparent 1px)', backgroundSize: '48px 48px' }}
        />

        <div className="relative z-10 p-12 xl:p-16 flex flex-col justify-between w-full">
          <Logo size={44} inverted animated showTagline tagline={t('ui.tagline')} />

          <div className="max-w-md">
            <p className="text-sm font-medium text-brand-500 mb-4">{t('login.internal')}</p>
            <h1 className="text-5xl font-bold text-white leading-[1.05] mb-6">
              {t('login.hero')}
            </h1>
            <p className="text-base text-white/60 max-w-sm">
              {t('login.hero_sub')}
            </p>

            <dl className="mt-10 grid grid-cols-3 gap-6 border-t border-white/10 pt-8">
              {[
                { k: t('login.k_cities'), v: t('login.v_cities') },
                { k: t('login.k_request'), v: t('login.v_request') },
                { k: t('login.k_docs'), v: t('login.v_docs') },
              ].map((i) => (
                <div key={i.k}>
                  <dt className="text-xs text-white/45 mb-1">{i.k}</dt>
                  <dd className="text-sm font-semibold text-white">{i.v}</dd>
                </div>
              ))}
            </dl>
          </div>

          <div className="flex gap-6 text-white/40 text-xs">
            <span>© {new Date().getFullYear()} First Delivery</span>
            <span>{t('login.country')}</span>
          </div>
        </div>
      </aside>

      {/* Auth form */}
      <main className="relative flex-1 flex flex-col items-center justify-center px-5 py-10 sm:p-12">
        {/* Language: the sign-in screen must be readable before there is an account */}
        <div className="absolute right-4 sm:right-6 segmented" style={{ top: 'max(1rem, env(safe-area-inset-top))' }} role="group" aria-label={t('login.language')}>
          {([['ru', 'RU'], ['kz', 'KZ'], ['en', 'EN']] as const).map(([id, label]) => (
            <button key={id} type="button" aria-pressed={language === id} onClick={() => setLanguage(id)}
              className={`segmented-item h-8 px-2.5 text-xs ${language === id ? 'segmented-item-active' : ''}`}>{label}</button>
          ))}
        </div>
        <div className="w-full max-w-[400px] animate-slide-up">
          {/* Mobile brand */}
          <div className="lg:hidden mb-10 flex flex-col items-center text-center">
            <LogoMark size={64} animated />
            <div className="mt-4 text-2xl font-extrabold tracking-[-0.03em] text-gray-900 dark:text-gray-100">
              First<span className="font-medium"> Delivery</span>
            </div>
            <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">{t('login.mobile_tag')}</p>
          </div>

          {isReset ? (
            <>
              <header className="mb-8">
                <h2 className="text-3xl font-bold mb-2">{t('login.reset_title')}</h2>
                <p className="text-sm text-gray-500 dark:text-gray-400">{t('login.reset_sub')}</p>
              </header>
              <form onSubmit={handleResetRequest} className="space-y-4">
                {error && (
                  <div role="alert" className="flex items-start gap-3 bg-error/10 border border-error/20 text-error-dark dark:text-red-400 text-sm p-3.5 rounded-xl">
                    <Icons.Alert size={18} className="mt-0.5 shrink-0" />
                    <span>{error}</span>
                  </div>
                )}
                {successMessage && (
                  <div role="status" className="flex items-start gap-3 bg-success/10 border border-success/20 text-success-dark dark:text-green-400 text-sm p-3.5 rounded-xl">
                    <Icons.CheckCircle size={18} className="mt-0.5 shrink-0" />
                    <span>{successMessage}</span>
                  </div>
                )}
                <Input id="reset-email" name="email" label={t('login.email')} required type="email" inputMode="email" placeholder="name@company.kz" value={email} autoComplete="email" leftIcon={inputIcon(Icons.Mail)} onChange={e => setEmail(e.target.value)} />
                <Button type="submit" disabled={loading || !email} variant="primary" fullWidth isLoading={loading} size="lg" className="!mt-6">
                  {t('login.send_link')}
                </Button>
                <button type="button" onClick={() => { setIsReset(false); setError(null); setSuccessMessage(null); }} className="w-full text-sm font-medium text-accent hover:underline">
                  {t('login.back_to_login')}
                </button>
              </form>
            </>
          ) : (
          <>
          <header className="mb-8">
            <h2 className="text-3xl font-bold mb-2">{isSignUp ? t('login.create') : t('login.signin_title')}</h2>
            <p className="text-sm text-gray-500 dark:text-gray-400">
              {isSignUp ? t('login.create_sub') : t('login.signin_sub')}
            </p>
          </header>

          {/* Mode switch */}
          <div className="segmented w-full mb-6" role="tablist">
            <button type="button" role="tab" aria-selected={!isSignUp} onClick={() => { setIsSignUp(false); setError(null); }} className={`segmented-item flex-1 justify-center h-9 ${!isSignUp ? 'segmented-item-active' : ''}`}>{t('login.tab_signin')}</button>
            <button type="button" role="tab" aria-selected={isSignUp} onClick={() => { setIsSignUp(true); setError(null); }} className={`segmented-item flex-1 justify-center h-9 ${isSignUp ? 'segmented-item-active' : ''}`}>{t('login.tab_signup')}</button>
          </div>

          <form onSubmit={handleAuth} className="space-y-4" noValidate={false}>
            {error && (
              <div role="alert" className="flex items-start gap-3 bg-error/10 border border-error/20 text-error-dark dark:text-red-400 text-sm p-3.5 rounded-xl animate-shake">
                <Icons.Alert size={18} className="mt-0.5 shrink-0" />
                <span>{error}</span>
              </div>
            )}
            {successMessage && (
              <div role="status" className="flex items-start gap-3 bg-success/10 border border-success/20 text-success-dark dark:text-green-400 text-sm p-3.5 rounded-xl">
                <Icons.CheckCircle size={18} className="mt-0.5 shrink-0" />
                <span>{successMessage}</span>
              </div>
            )}

            {isSignUp && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <Input id="name" name="name" label={t('login.name')} required type="text" placeholder={t('login.name_ph')} value={name} autoComplete="name" onChange={e => setName(e.target.value)} />
                <CompanyPicker id="company" label={t('login.company')} required value={companyName} onChange={setCompanyName} email={email} />
              </div>
            )}

            <Input id="email" name="email" label={t('login.email')} required type="email" inputMode="email" placeholder="name@company.kz" value={email} autoComplete="email" leftIcon={inputIcon(Icons.Mail)} onChange={e => setEmail(e.target.value)} />

            <div>
              <Input id="password" name="password" label={t('login.password')} required type={showPassword ? 'text' : 'password'} placeholder={t('ui.min_6')} value={password} autoComplete={isSignUp ? 'new-password' : 'current-password'} leftIcon={inputIcon(Icons.Lock)}
                rightSlot={
                  <button type="button" onClick={() => setShowPassword(v => !v)} className="text-gray-400 hover:text-gray-700 dark:hover:text-gray-200 p-1" aria-label={showPassword ? t('ui.hide_password') : t('ui.show_password')}>
                    {showPassword ? <Icons.EyeOff size={18} /> : <Icons.Eye size={18} />}
                  </button>
                }
                onChange={e => setPassword(e.target.value)} />
            </div>

            {!isSignUp && (
              <div className="flex items-center justify-between">
                <label className="flex items-center gap-2 cursor-pointer select-none text-sm text-gray-600 dark:text-gray-300">
                  <input
                    type="checkbox"
                    className="w-4 h-4 rounded border-gray-300 dark:border-white/[0.07] accent-brand-500"
                    checked={rememberMe}
                    onChange={(e) => setRememberMe(e.target.checked)}
                  />
                  {t('login.remember')}
                </label>
                <button type="button" onClick={() => { setIsReset(true); setError(null); setSuccessMessage(null); }} className="text-sm font-medium text-accent hover:underline">{t('login.forgot')}</button>
              </div>
            )}

            <Button type="submit" disabled={loading} variant="primary" fullWidth isLoading={loading} size="lg" className="!mt-6">
              {isSignUp ? t('login.signup_btn') : t('login.signin_btn')}
            </Button>
          </form>
          </>
          )}

          <p className="mt-8 text-center text-xs text-gray-500 dark:text-gray-400">
            {t('login.need_help')}{' '}
            <a href={SUPPORT_WHATSAPP_URL} target="_blank" rel="noopener noreferrer" className="font-medium text-accent hover:underline">{t('ui.write_whatsapp')}</a>
          </p>
        </div>
      </main>
    </div>
  );
};
