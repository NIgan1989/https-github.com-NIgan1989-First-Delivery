import React, { useState, useEffect } from 'react';
import { Button } from '../components/Button';
import { Input } from '../components/Input';
import { UserRole } from '../types';
import { supabase } from '../services/supabase';

const ADMIN_EMAILS = [
  'aidar.karabalayev@firstdelivery.kz',
  'maxat.iskaliyev@gmail.com'
];

interface LoginViewProps {
  onDemoLogin?: () => void;
}

export const LoginView: React.FC<LoginViewProps> = ({ onDemoLogin }) => {
  const [isSignUp, setIsSignUp] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [rememberMe, setRememberMe] = useState(false);

  // Form states
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [name, setName] = useState('');
  const [companyName, setCompanyName] = useState('');

  useEffect(() => {
    const savedEmail = localStorage.getItem('fd_saved_email');
    if (savedEmail) {
      setEmail(savedEmail);
      setRememberMe(true);
    }
  }, []);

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
        });

        if (authError) {
           if (authError.message.includes("User already registered")) {
              setError("Пользователь с таким Email уже существует. Пожалуйста, войдите.");
              return;
           }
           throw authError;
        }

        if (authData.user) {
          const assignedRole = ADMIN_EMAILS.includes(email.toLowerCase().trim()) 
            ? UserRole.ADMIN 
            : UserRole.PARTNER;

          const { error: profileError } = await supabase
            .from('profiles')
            .insert({
              id: authData.user.id,
              name: name || 'Пользователь',
              role: assignedRole, 
              company_name: companyName || 'Частное лицо',
              email: email
            });
          
          if (profileError) console.warn("Profile creation failed:", profileError);

          if (!authData.session) {
            setSuccessMessage("Регистрация успешна! Пожалуйста, проверьте почту для подтверждения.");
            setIsSignUp(false);
          }
        }
      } else {
        const timeoutPromise = new Promise((_, reject) => {
          setTimeout(() => reject(new Error("Превышено время ожидания. Проверьте подключение к интернету.")), 15000);
        });

        const signInPromise = supabase.auth.signInWithPassword({ email, password });
        
        try {
            const result = await Promise.race([
                signInPromise,
                timeoutPromise
            ]) as any;

            if (result.error) {
                 if (result.error.message.includes("Email not confirmed")) {
                    throw new Error("Ваш Email еще не подтвержден.");
                 }
                 throw result.error;
            }
        } catch (raceError: any) {
             throw raceError;
        }

        if (rememberMe) {
          localStorage.setItem('fd_saved_email', email);
        } else {
          localStorage.removeItem('fd_saved_email');
        }
      }
    } catch (err: any) {
      setError(err.message || "Ошибка аутентификации");
    } finally {
      setTimeout(() => {
          setLoading(false);
      }, 500);
    }
  };

  return (
    <div className="min-h-screen flex bg-brand-light dark:bg-brand-dark-950 transition-colors font-sans">
      {/* Left Side: Image & Branding (Desktop only) */}
      <div className="hidden lg:flex lg:w-1/2 relative overflow-hidden">
        {/* <div className="absolute inset-0 bg-[url('https://images.unsplash.com/photo-1541625602330-2277a4c4b28d?q=80&w=1600&auto=format&fit=crop')] bg-cover bg-center"></div> */}
        <div className="absolute inset-0 bg-brand-dark-900"></div>
        <div className="absolute inset-0 bg-gradient-to-tr from-brand-dark-950 via-brand-dark-900/60 to-transparent"></div>
        
        <div className="relative z-10 p-16 flex flex-col justify-between w-full">
          <div>
            <div className="inline-flex items-center gap-4 mb-12">
              <div className="bg-brand-yellow-500 w-14 h-14 rounded-2xl flex items-center justify-center text-brand-dark-900 font-black text-2xl border-4 border-brand-yellow-400/50 shadow-2xl">FD</div>
              <h1 className="text-3xl font-display font-black text-white tracking-tighter">First Delivery</h1>
            </div>
            
            <div className="max-w-md">
              <h2 className="text-4xl font-display font-black text-white leading-tight mb-6">Ваш надежный партнер в мире спецтехники</h2>
              <p className="text-xl text-gray-300 font-medium">Аренда тяжелой и легкой техники для ваших самых амбициозных проектов по всему Казахстану.</p>
            </div>
          </div>
          
          <div className="flex gap-8 text-white/50 font-bold uppercase tracking-[0.2em] text-[10px]">
            <span>© 2025 First Delivery</span>
            <span>г. Алматы, Казахстан</span>
          </div>
        </div>
      </div>

      {/* Right Side: Auth Form */}
      <div className="flex-1 flex flex-col items-center justify-center p-6 sm:p-12 lg:p-24 relative overflow-hidden">
        {/* Mobile-only background elements */}
        {/* <div className="lg:hidden absolute inset-0 bg-[url('https://images.unsplash.com/photo-1541625602330-2277a4c4b28d?q=80&w=800&auto=format&fit=crop')] bg-cover bg-center opacity-20 dark:opacity-20"></div> */}
        <div className="lg:hidden absolute inset-0 bg-brand-dark-900 opacity-20 dark:opacity-20"></div>
        <div className="lg:hidden absolute inset-0 bg-gradient-to-t from-brand-light via-brand-light/90 to-transparent dark:from-brand-dark-950 dark:via-brand-dark-950/80 dark:to-transparent"></div>

        <div className="w-full max-w-md relative z-10 animate-slide-up">
          {/* Mobile Header */}
          <div className="lg:hidden mb-10 text-center">
             <div className="bg-brand-yellow-500 inline-flex w-16 h-16 rounded-[1.8rem] items-center justify-center text-brand-dark-900 font-black text-2xl border-4 border-brand-yellow-400 mb-4 shadow-xl shadow-brand-yellow-500/20">FD</div>
             <h2 className="text-2xl font-display font-black text-gray-900 dark:text-white">First Delivery</h2>
             <p className="text-[10px] font-bold text-gray-500 uppercase tracking-widest mt-1">Machinery Rental</p>
          </div>

          <div className="bg-white/60 dark:bg-brand-dark-900/60 backdrop-blur-xl border border-white/50 dark:border-brand-dark-800 p-8 sm:p-10 rounded-[2.5rem] shadow-2xl lg:bg-transparent lg:backdrop-blur-none lg:border-none lg:shadow-none lg:p-0">
            <header className="mb-10">
               <h3 className="text-3xl font-display font-black text-gray-900 dark:text-white mb-2">{isSignUp ? 'Создать аккаунт' : 'С возвращением!'}</h3>
               <p className="text-gray-500 dark:text-gray-400 font-medium">
                 {isSignUp ? 'Начните работу с нами сегодня' : 'Войдите в свою учетную запись, чтобы продолжить'}
               </p>
            </header>

            <form onSubmit={handleAuth} className="space-y-5">
              {error && <div className="bg-error/10 border border-error/20 text-error text-xs p-4 rounded-2xl text-center font-bold animate-shake">{error}</div>}
              {successMessage && <div className="bg-success/10 border border-success/20 text-success text-xs p-4 rounded-2xl text-center font-bold">{successMessage}</div>}

              {isSignUp && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <Input 
                    label="Имя Фамилия"
                    required
                    type="text" 
                    placeholder="Алихан Ибрагимов"
                    value={name}
                    autoComplete="name"
                    onChange={e => setName(e.target.value)}
                  />
                  <Input 
                    label="Компания"
                    required
                    type="text" 
                    placeholder="ТОО СпецСтрой"
                    value={companyName}
                    autoComplete="organization"
                    onChange={e => setCompanyName(e.target.value)}
                  />
                </div>
              )}

              <Input 
                label="Электронная почта"
                required
                type="email" 
                placeholder="example@mail.kz"
                value={email}
                autoComplete="email"
                onChange={e => setEmail(e.target.value)}
              />
              
              <Input 
                label="Пароль"
                required
                type="password" 
                placeholder="••••••••"
                value={password}
                autoComplete="current-password"
                onChange={e => setPassword(e.target.value)}
              />

              {!isSignUp && (
                <div className="flex items-center justify-between px-1">
                  <label className="flex items-center cursor-pointer group select-none">
                    <input
                      type="checkbox"
                      className="sr-only"
                      checked={rememberMe}
                      onChange={(e) => setRememberMe(e.target.checked)}
                    />
                    <div className={`w-5 h-5 rounded-md border transition-all flex items-center justify-center ${
                      rememberMe ? 'bg-brand-yellow-500 border-brand-yellow-500 text-brand-dark-900' : 'bg-gray-100 dark:bg-brand-dark-800 border-gray-300 dark:border-brand-dark-700'
                    }`}>
                      {rememberMe && <svg xmlns="http://www.w3.org/2000/svg" className="w-3.5 h-3.5 font-bold" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round"><polyline points="20 6 9 17 4 12"></polyline></svg>}
                    </div>
                    <span className={`text-xs ml-2 font-bold ${rememberMe ? 'text-gray-900 dark:text-gray-200' : 'text-gray-500'}`}>Запомнить меня</span>
                  </label>
                  <button type="button" className="text-xs font-bold text-brand-yellow-500 hover:underline transition-all">Забыли пароль?</button>
                </div>
              )}

              <Button 
                type="submit" 
                disabled={loading} 
                variant="primary" 
                fullWidth 
                isLoading={loading}
                className="h-14 text-base shadow-xl shadow-brand-yellow-500/20"
              >
                {isSignUp ? 'Зарегистрироваться' : 'Войти в систему'}
              </Button>
              
              {!isSignUp && (
                <button 
                  type="button"
                  onClick={() => {
                    if (onDemoLogin) {
                        onDemoLogin();
                    } else {
                        alert("Демо-режим недоступен");
                    }
                  }}
                  className="w-full text-xs text-gray-400 font-medium hover:text-gray-600 dark:hover:text-gray-200 transition-colors mt-2"
                >
                  Войти в Демо-режиме (без сервера)
                </button>
              )}

              <div className="text-center mt-8">
                <p className="text-sm text-gray-500 font-medium">
                  {isSignUp ? 'Уже есть аккаунт?' : 'Впервые у нас?'}
                  <button 
                    type="button" 
                    onClick={() => setIsSignUp(!isSignUp)}
                    className="ml-2 text-brand-yellow-500 font-black hover:underline transition-all"
                  >
                    {isSignUp ? 'Войти' : 'Создать аккаунт'}
                  </button>
                </p>
              </div>
            </form>
          </div>
        </div>
      </div>
    </div>
  );
};