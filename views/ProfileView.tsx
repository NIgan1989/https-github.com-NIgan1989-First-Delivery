import React, { useState, useEffect } from 'react';
import { Button } from '../components/Button';
import { User, UserRole, RentRequest, RequestStatus, EquipmentType, Equipment } from '../types';
import { updateProfile } from '../services/supabase';
import { useLanguage } from '../context/LanguageContext';
import { Icons } from '../components/Icons';
import { findGroupCompany } from '../lib/companyGroup';
import { CompanyPicker } from '../components/CompanyPicker';

interface ProfileViewProps {
  user: User | null;
  onLogout: () => void;
  onUpdateUser: (user: User) => void;
  requests?: RentRequest[];
  equipmentList?: Equipment[];
  onNavigate?: (view: string) => void;
  /** Partner: catalog with the «Избранное» filter on */
  onOpenFavorites?: () => void;
  onStatusChange?: (reqId: string, status: RequestStatus) => void;
  onUpdateEquipment?: (item: Equipment) => Promise<void>;
}

export const ProfileView: React.FC<ProfileViewProps> = ({ 
    user, 
    onLogout, 
    onUpdateUser, 
    requests = [], 
    equipmentList = [], 
    onNavigate,
    onOpenFavorites,
    onStatusChange,
    onUpdateEquipment
}) => {
  const { t } = useLanguage();
  const [viewMode, setViewMode] = useState<'PROFILE' | 'ANALYTICS'>('PROFILE');
  const [isEditing, setIsEditing] = useState(false);
  const [loading, setLoading] = useState(false);
  
  // Form State
  const [name, setName] = useState('');
  const [companyName, setCompanyName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [jobTitle, setJobTitle] = useState('');
  const [avatar, setAvatar] = useState<string | undefined>(undefined);
  const [city, setCity] = useState('');

  const isAdmin = user?.role === UserRole.ADMIN;
  // Live: recognized from the e-mail or from what is typed in «Компания»
  const group = findGroupCompany({ email: email || user?.email, companyName });

  useEffect(() => {
    if (user) {
      setName(user.name);
      setCompanyName(user.companyName || '');
      setPhone(user.phone || '');
      setEmail(user.email || '');
      setJobTitle(user.jobTitle || '');
      setAvatar(user.avatarUrl);
      setCity(user.city || '');
    }
  }, [user, isEditing]);

  const handleAvatarChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        setAvatar(reader.result as string);
      };
      reader.readAsDataURL(file);
    }
  };

  const handleSave = async () => {
    if (!user) return;
    setLoading(true);
    try {
      const updates = {
        name,
        companyName,
        phone,
        email,
        jobTitle,
        avatarUrl: avatar,
        city
      };
      
      await updateProfile(user.id, updates);
      
      onUpdateUser({
        ...user,
        ...updates
      });
      setIsEditing(false);
    } catch (error) {
      console.error("Save profile error:", error);
      alert(t('common.error'));
    } finally {
      setLoading(false);
    }
  };

  // --- PARTNER ANALYTICS LOGIC ---
  const relevantRequests = requests.filter(r => r.userId === user?.id);
  const approvedRequests = relevantRequests.filter(r => r.status === RequestStatus.APPROVED);
  const totalMoney = approvedRequests.reduce((sum, r) => sum + r.totalPrice, 0);
  const pendingCount = relevantRequests.filter(r => r.status === RequestStatus.PENDING).length;
  const approvedCount = approvedRequests.length;
  const rejectedCount = relevantRequests.filter(r => r.status === RequestStatus.REJECTED).length;
  const averageOrder = approvedCount > 0 ? Math.round(totalMoney / approvedCount) : 0;

  const getFavoriteCategory = () => {
      if (approvedRequests.length === 0) return t('analytics.no_data');
      const counts: Record<string, number> = { [EquipmentType.HEAVY]: 0, [EquipmentType.LIGHT]: 0, [EquipmentType.CARS]: 0, [EquipmentType.PARTNER]: 0 };
      approvedRequests.forEach(r => { if (counts[r.equipmentType] !== undefined) counts[r.equipmentType]++ });
      const max = Object.entries(counts).reduce((a, b) => a[1] > b[1] ? a : b);
      
      switch(max[0]) {
          case EquipmentType.HEAVY: return t('catalog.category_heavy');
          case EquipmentType.LIGHT: return t('catalog.category_light');
          case EquipmentType.CARS: return t('catalog.category_cars');
          case EquipmentType.PARTNER: return t('catalog.category_partner');
          default: return t('analytics.other');
      }
  };

  // --- RENDER ---

  // 2. PARTNER STATISTICS VIEW
  if (viewMode === 'ANALYTICS' && !isAdmin) {
      return (
        <div className="max-w-3xl">
             <div className="flex justify-between items-center mb-8">
                <h1 className="page-title m-0">{t('analytics.my_stats')}</h1>
                <Button variant="secondary" size="sm" onClick={() => setViewMode('PROFILE')} leftIcon={<Icons.ChevronLeft size={16} />}>
                      {t('common.back')}
                </Button>
             </div>

             <div className="rounded-3xl p-6 relative overflow-hidden mb-4 bg-gray-950 text-white border border-gray-800 dark:bg-surface dark:border-white/[0.07]">
                <div className="absolute -top-24 -right-24 w-64 h-64 rounded-full bg-brand-500/20 blur-3xl" />
                <div className="relative z-10">
                    <p className="text-sm text-white/60 mb-1 m-0">{t('analytics.total_spent')}</p>
                    <div className="text-4xl font-bold tracking-tight mb-4 tabular">
                        {totalMoney.toLocaleString('ru-RU')} <span className="text-2xl text-brand-500">₸</span>
                    </div>
                    <span className="inline-flex items-center gap-2 text-xs font-medium bg-white/10 px-2.5 py-1 rounded-full">
                        {t('analytics.expenses')} <span className="text-white/50">· {t('analytics.all_time')}</span>
                    </span>
                </div>
            </div>

            <div className="grid grid-cols-2 gap-3 mb-6">
                <div className="bg-white dark:bg-surface p-4 rounded-3xl border border-gray-200 dark:border-white/[0.07] shadow-sm">
                    <div className="w-10 h-10 bg-orange-500/20 text-orange-500 dark:text-orange-400 rounded-xl flex items-center justify-center mb-3">
                        <svg xmlns="http://www.w3.org/2000/svg" className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>
                    </div>
                    <h4 className="text-2xl font-bold text-gray-900 dark:text-gray-100">{pendingCount}</h4>
                    <p className="text-xs text-gray-500 dark:text-gray-400 font-bold ">{t('requests.status_pending')}</p>
                </div>

                <div className="bg-white dark:bg-surface p-4 rounded-3xl border border-gray-200 dark:border-white/[0.07] shadow-sm">
                    <div className="w-10 h-10 bg-green-500/20 text-green-500 dark:text-green-400 rounded-xl flex items-center justify-center mb-3">
                        <svg xmlns="http://www.w3.org/2000/svg" className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>
                    </div>
                    <h4 className="text-lg font-bold text-gray-900 dark:text-gray-100 truncate">{getFavoriteCategory()}</h4>
                    <p className="text-xs text-gray-500 dark:text-gray-400 font-bold ">{t('analytics.favorite_category')}</p>
                </div>

                <div className="bg-white dark:bg-surface p-4 rounded-3xl border border-gray-200 dark:border-white/[0.07] shadow-sm">
                    <div className="w-10 h-10 bg-purple-500/20 text-purple-500 dark:text-purple-400 rounded-xl flex items-center justify-center mb-3">
                        <svg xmlns="http://www.w3.org/2000/svg" className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 7h6m0 10v-3m-3 3h.01M9 17h.01M9 14h.01M12 14h.01M15 11h.01M12 11h.01M9 11h.01M7 21h10a2 2 0 002-2V5a2 2 0 00-2-2H7a2 2 0 00-2 2v14a2 2 0 002 2z" /></svg>
                    </div>
                    <h4 className="text-lg font-bold text-gray-900 dark:text-gray-100">{averageOrder.toLocaleString('ru-RU')} ₸</h4>
                    <p className="text-xs text-gray-500 dark:text-gray-400 font-bold ">{t('analytics.average_check')}</p>
                </div>

                <div className="bg-white dark:bg-surface p-4 rounded-3xl border border-gray-200 dark:border-white/[0.07] shadow-sm">
                    <div className="w-10 h-10 bg-red-500/20 text-red-500 dark:text-red-400 rounded-xl flex items-center justify-center mb-3">
                        <svg xmlns="http://www.w3.org/2000/svg" className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12" /></svg>
                    </div>
                    <h4 className="text-2xl font-bold text-gray-900 dark:text-gray-100">{rejectedCount}</h4>
                    <p className="text-xs text-gray-500 dark:text-gray-400 font-bold ">{t('requests.status_rejected')}</p>
                </div>
            </div>
        </div>
      );
  }

  // 3. MAIN PROFILE VIEW
  const fields: Array<{ key: string; label: string; value: string; set?: (v: string) => void; placeholder?: string; type?: string }> = [
    { key: 'name', label: t('auth.name'), value: name, set: setName },
    { key: 'job', label: t('profile.job_title'), value: jobTitle, set: setJobTitle },
    { key: 'company', label: t('profile.company'), value: companyName, set: setCompanyName },
    { key: 'city', label: t('catalog.filter_city'), value: city, set: setCity },
    { key: 'phone', label: t('profile.phone'), value: phone, set: setPhone, placeholder: '+7 (___) ___-__-__', type: 'tel' },
  ];

  return (
    <div className="max-w-2xl mx-auto">
        <header className="page-header">
            <div>
              <h1 className="page-title">{t('profile.title')}</h1>
              <p className="page-subtitle">{isAdmin ? t('profile.role_admin') : group ? t('prof.group_employee') : t('profile.role_partner')}{companyName ? ` · ${companyName}` : ''}</p>
            </div>
        </header>

        {/* Identity */}
        <section className="card p-5 sm:p-6 flex items-center gap-4 sm:gap-5">
            <div className="relative group shrink-0">
                <div className="w-16 h-16 sm:w-20 sm:h-20 rounded-2xl overflow-hidden bg-brand-100 dark:bg-brand-500/15 text-brand-800 dark:text-brand-400 flex items-center justify-center text-2xl font-bold">
                    {avatar ? <img src={avatar} className="w-full h-full object-cover" alt="" /> : (name ? name[0].toUpperCase() : 'U')}
                </div>
                {isEditing && (
                    <label className="absolute inset-0 bg-black/55 flex items-center justify-center cursor-pointer rounded-2xl text-white" aria-label={t('prof.change_photo')}>
                        <Icons.Edit size={18} />
                        <input type="file" className="hidden" accept="image/*" onChange={handleAvatarChange} />
                    </label>
                )}
            </div>
            <div className="min-w-0 flex-1">
                <h2 className="text-lg sm:text-xl font-semibold m-0 truncate">{name}</h2>
                <p className="text-sm text-gray-500 dark:text-gray-400 m-0 truncate">{email}</p>
                <div className="flex flex-wrap gap-1.5 mt-2">
                  {(isAdmin || !group) && <span className="badge badge-warning">{isAdmin ? t('profile.role_admin') : t('profile.role_partner')}</span>}
                  {group ? (
                    <span className="badge badge-success" title={t(group.by === 'email' ? 'prof.group_by_email' : 'prof.group_by_company')} data-testid="group-badge">
                      <Icons.CheckCircle size={12} />{t('prof.group_employee')}
                    </span>
                  ) : !isAdmin && (
                    <span className="badge badge-neutral">{t('prof.external')}</span>
                  )}
                </div>
            </div>
            {!isEditing && (
              <Button variant="secondary" size="sm" onClick={() => setIsEditing(true)} leftIcon={<Icons.Edit size={14} />} className="hidden sm:inline-flex">
                {t('profile.edit_profile')}
              </Button>
            )}
        </section>

        {/* Details */}
        <section className="card mt-4 overflow-hidden">
          {isEditing ? (
            <div className="p-5 sm:p-6 space-y-4">
              {fields.map(f => f.key === 'company' ? (
                <CompanyPicker key={f.key} id="pf-company" label={f.label} value={companyName} onChange={setCompanyName} email={email || user?.email} />
              ) : (
                <div key={f.key}>
                  <label htmlFor={`pf-${f.key}`} className="label">{f.label}</label>
                  <input id={`pf-${f.key}`} type={f.type || 'text'} inputMode={f.type === 'tel' ? 'tel' : undefined} autoComplete={({ name: 'name', job: 'organization-title', city: 'address-level2', phone: 'tel' } as Record<string, string>)[f.key]} value={f.value} placeholder={f.placeholder} onChange={e => f.set && f.set(e.target.value)} className="field" />
                </div>
              ))}
              <div className="flex gap-3 pt-2">
                <Button variant="secondary" onClick={() => setIsEditing(false)} className="flex-1">{t('common.cancel')}</Button>
                <Button variant="primary" onClick={handleSave} isLoading={loading} disabled={loading} className="flex-1">
                  {t('common.save')}
                </Button>
              </div>
            </div>
          ) : (
            <dl className="divide-y divide-gray-100 dark:divide-white/[0.06]">
              {fields.map(f => (
                <div key={f.key} className="flex items-center justify-between gap-4 px-5 sm:px-6 py-3.5">
                  <dt className="text-sm text-gray-500 dark:text-gray-400">{f.label}</dt>
                  <dd className={`text-sm text-right truncate ${f.value ? 'text-gray-900 dark:text-gray-100 font-medium' : 'text-gray-400'}`}>{f.value || (f.key === 'company' && group ? group.company.name : t('ui.not_specified'))}</dd>
                </div>
              ))}
              <div className="flex items-center justify-between gap-4 px-5 sm:px-6 py-3.5">
                <dt className="text-sm text-gray-500 dark:text-gray-400">{t('auth.email')}</dt>
                <dd className="text-sm text-right flex items-center gap-2 min-w-0">
                  <span className="truncate text-gray-900 dark:text-gray-100 font-medium">{email}</span>
                  <Icons.CheckCircle size={16} className="text-success shrink-0" aria-label={t('prof.verified')} />
                </dd>
              </div>
            </dl>
          )}
        </section>

        {!isEditing && (
          <Button variant="secondary" onClick={() => setIsEditing(true)} fullWidth leftIcon={<Icons.Edit size={16} />} className="mt-4 sm:hidden">
            {t('profile.edit_profile')}
          </Button>
        )}

        {/* Shortcuts (iOS grouped list) */}
        <section className="card mt-4 overflow-hidden divide-y divide-gray-100">
          {[
            ...(!isAdmin
              ? [{ id: 'favs', label: t('prof.favs'), sub: t('prof.favs_sub'), icon: <Icons.Heart size={19} />, tint: 'bg-rose-50 text-rose-600', run: () => onOpenFavorites?.() },
                 { id: 'stats', label: t('analytics.my_stats'), sub: t('analytics.partner_desc'), icon: <Icons.BarChart size={19} />, tint: 'bg-brand-100 text-brand-700', run: () => setViewMode('ANALYTICS') }]
              : []),
            { id: 'settings', label: t('page.settings'), sub: t('prof.settings_sub'), icon: <Icons.Settings size={19} />, tint: 'bg-gray-100 text-gray-600', run: () => onNavigate?.('settings') },
            { id: 'support', label: t('page.support'), sub: t('prof.support_sub'), icon: <Icons.Help size={19} />, tint: 'bg-emerald-50 text-emerald-600', run: () => onNavigate?.('support') },
          ].map(m => (
            <button key={m.id} onClick={m.run} className="w-full flex items-center gap-3 px-4 py-3 text-left hover:bg-gray-50 active:bg-gray-100 transition-colors">
              <span className={`w-10 h-10 rounded-2xl flex items-center justify-center shrink-0 ${m.tint}`}>{m.icon}</span>
              <span className="min-w-0 flex-1">
                <span className="block text-[15px] font-medium text-gray-900">{m.label}</span>
                <span className="block text-xs text-gray-500 truncate">{m.sub}</span>
              </span>
              <Icons.ChevronRight size={18} className="text-gray-300 shrink-0" />
            </button>
          ))}
        </section>

        <button
          onClick={onLogout}
          className="mt-4 w-full h-12 rounded-2xl bg-white border border-gray-200 text-error font-medium text-sm inline-flex items-center justify-center gap-2 hover:bg-error/5 transition-colors"
        >
          <Icons.Logout size={18} /> {t('nav.logout')}
        </button>
    </div>
  );
};
