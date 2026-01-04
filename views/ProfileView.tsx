import React, { useState, useEffect } from 'react';
import { Button } from '../components/Button';
import { User, UserRole, RentRequest, RequestStatus, EquipmentType, Equipment } from '../types';
import { updateProfile } from '../services/supabase';
import { AdminDashboardView } from './AdminDashboardView';
import { useLanguage } from '../context/LanguageContext';

interface ProfileViewProps {
  user: User | null;
  onLogout: () => void;
  onUpdateUser: (user: User) => void;
  requests?: RentRequest[];
  equipmentList?: Equipment[];
  onNavigate?: (view: string) => void;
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
      const counts: Record<string, number> = { [EquipmentType.HEAVY]: 0, [EquipmentType.LIGHT]: 0, [EquipmentType.CARS]: 0 };
      approvedRequests.forEach(r => { if (counts[r.equipmentType] !== undefined) counts[r.equipmentType]++ });
      const max = Object.entries(counts).reduce((a, b) => a[1] > b[1] ? a : b);
      
      switch(max[0]) {
          case EquipmentType.HEAVY: return t('catalog.category_heavy');
          case EquipmentType.LIGHT: return t('catalog.category_light');
          case EquipmentType.CARS: return t('catalog.category_cars');
          default: return t('analytics.other');
      }
  };

  // --- RENDER ---

  // 1. ADMIN DASHBOARD VIEW (Rendered inside Profile)
  if (viewMode === 'ANALYTICS' && isAdmin) {
      return (
          <div className="pt-2 pb-20">
              <div className="px-4 mb-4">
                  <Button variant="secondary" onClick={() => setViewMode('PROFILE')} className="text-xs py-2">
                      ← {t('common.back')}
                  </Button>
              </div>
              <AdminDashboardView 
                  requests={requests}
                  equipmentList={equipmentList}
                  onStatusChange={onStatusChange || (() => {})}
                  onUpdateEquipment={onUpdateEquipment || (async () => {})}
              />
          </div>
      );
  }

  // 2. PARTNER STATISTICS VIEW
  if (viewMode === 'ANALYTICS' && !isAdmin) {
      return (
        <div className="pt-8 pb-24 px-4 max-w-2xl mx-auto animate-fade-in">
             <div className="flex justify-between items-center mb-8">
                <Button variant="secondary" onClick={() => setViewMode('PROFILE')} className="text-xs py-2">
                      ← {t('common.back')}
                </Button>
                <h2 className="text-2xl font-black text-gray-900 dark:text-white">{t('analytics.my_stats')}</h2>
             </div>

             <div className="rounded-[2rem] p-6 shadow-xl relative overflow-hidden mb-6 bg-gradient-to-br from-blue-500 via-blue-600 to-blue-700 shadow-blue-500/20">
                <div className="relative z-10 text-white">
                    <p className="font-bold text-xs uppercase tracking-wider opacity-80 mb-1">{t('analytics.total_spent')}</p>
                    <h3 className="text-4xl font-black tracking-tight mb-4 text-white">
                        {totalMoney.toLocaleString()} <span className="text-2xl opacity-70">₸</span>
                    </h3>
                    <div className="flex items-center gap-2 text-sm font-bold bg-black/10 inline-flex px-3 py-1.5 rounded-lg">
                        <span>↘ {t('analytics.expenses')}</span>
                        <span className="opacity-60 font-normal">{t('analytics.all_time')}</span>
                    </div>
                </div>
                <div className="absolute -right-6 -bottom-10 text-9xl opacity-10 rotate-12 text-white">💳</div>
            </div>

            <div className="grid grid-cols-2 gap-3 mb-6">
                <div className="bg-white dark:bg-gray-800 p-4 rounded-3xl border border-gray-200 dark:border-gray-700 shadow-sm">
                    <div className="w-10 h-10 bg-orange-500/20 text-orange-500 dark:text-orange-400 rounded-xl flex items-center justify-center mb-3">
                        <svg xmlns="http://www.w3.org/2000/svg" className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>
                    </div>
                    <h4 className="text-2xl font-black text-gray-900 dark:text-white">{pendingCount}</h4>
                    <p className="text-xs text-gray-500 dark:text-gray-400 font-bold uppercase">{t('requests.status_pending')}</p>
                </div>

                <div className="bg-white dark:bg-gray-800 p-4 rounded-3xl border border-gray-200 dark:border-gray-700 shadow-sm">
                    <div className="w-10 h-10 bg-green-500/20 text-green-500 dark:text-green-400 rounded-xl flex items-center justify-center mb-3">
                        <svg xmlns="http://www.w3.org/2000/svg" className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>
                    </div>
                    <h4 className="text-lg font-black text-gray-900 dark:text-white truncate">{getFavoriteCategory()}</h4>
                    <p className="text-[10px] text-gray-500 dark:text-gray-400 font-bold uppercase">{t('analytics.favorite_category')}</p>
                </div>

                <div className="bg-white dark:bg-gray-800 p-4 rounded-3xl border border-gray-200 dark:border-gray-700 shadow-sm">
                    <div className="w-10 h-10 bg-purple-500/20 text-purple-500 dark:text-purple-400 rounded-xl flex items-center justify-center mb-3">
                        <svg xmlns="http://www.w3.org/2000/svg" className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 7h6m0 10v-3m-3 3h.01M9 17h.01M9 14h.01M12 14h.01M15 11h.01M12 11h.01M9 11h.01M7 21h10a2 2 0 002-2V5a2 2 0 00-2-2H7a2 2 0 00-2 2v14a2 2 0 002 2z" /></svg>
                    </div>
                    <h4 className="text-lg font-black text-gray-900 dark:text-white">{averageOrder.toLocaleString()} ₸</h4>
                    <p className="text-[10px] text-gray-500 dark:text-gray-400 font-bold uppercase">{t('analytics.average_check')}</p>
                </div>

                <div className="bg-white dark:bg-gray-800 p-4 rounded-3xl border border-gray-200 dark:border-gray-700 shadow-sm">
                    <div className="w-10 h-10 bg-red-500/20 text-red-500 dark:text-red-400 rounded-xl flex items-center justify-center mb-3">
                        <svg xmlns="http://www.w3.org/2000/svg" className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12" /></svg>
                    </div>
                    <h4 className="text-2xl font-black text-gray-900 dark:text-white">{rejectedCount}</h4>
                    <p className="text-xs text-gray-500 dark:text-gray-400 font-bold uppercase">{t('requests.status_rejected')}</p>
                </div>
            </div>
        </div>
      );
  }

  // 3. MAIN PROFILE VIEW
  return (
    <div className="pt-8 pb-24 px-4 max-w-2xl mx-auto">
        {/* Header */}
        <div className="flex justify-between items-end mb-8">
            <div>
            <h2 className="text-3xl font-black text-gray-900 dark:text-white">{t('profile.title')}</h2>
            <p className="text-gray-500 text-sm">{t('requests.subtitle_user')}</p>
            </div>
            <button onClick={onLogout} className="text-red-500 font-bold text-xs uppercase tracking-wider hover:bg-red-50 dark:hover:bg-red-900/20 px-3 py-2 rounded-xl transition-colors">
            {t('nav.logout')}
            </button>
        </div>

        {/* Main Card */}
        <div className="bg-white dark:bg-gray-800 rounded-[2.5rem] p-8 shadow-sm border border-gray-200 dark:border-gray-700">
            {/* Avatar */}
            <div className="flex flex-col items-center mb-8">
            <div className="relative group">
                <div className="w-24 h-24 rounded-3xl overflow-hidden bg-gray-100 dark:bg-gray-700 flex items-center justify-center text-3xl font-bold text-gray-400">
                    {avatar ? <img src={avatar} className="w-full h-full object-cover" alt="" /> : (name ? name[0] : 'U')}
                </div>
                {isEditing && (
                    <label className="absolute inset-0 bg-black/50 flex items-center justify-center cursor-pointer opacity-0 group-hover:opacity-100 transition-opacity rounded-3xl">
                        <span className="text-white text-xs font-bold uppercase">{t('admin_equipment.edit')}</span>
                        <input type="file" className="hidden" accept="image/*" onChange={handleAvatarChange} />
                    </label>
                )}
            </div>
            {!isEditing && (
                <div className="mt-4 text-center">
                    <h3 className="text-xl font-bold text-gray-900 dark:text-white">{name}</h3>
                    <p className="text-brand-yellow font-bold text-xs uppercase tracking-wider mt-1">{isAdmin ? t('profile.role_admin') : t('profile.role_partner')}</p>
                </div>
            )}
            </div>

            {/* Form */}
            <div className="space-y-5">
            <div>
                <label className="text-[10px] font-bold text-gray-400 uppercase tracking-widest ml-1 mb-1 block">{t('auth.name')}</label>
                {isEditing ? (
                    <input 
                        value={name} 
                        onChange={e => setName(e.target.value)} 
                        className="w-full bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-700 rounded-xl p-3 outline-none focus:border-brand-yellow text-gray-900 dark:text-white transition-colors text-sm shadow-sm" 
                    />
                ) : (
                    <div className="text-gray-900 dark:text-white font-medium p-3 bg-gray-50 dark:bg-gray-700/50 rounded-xl border border-transparent">{name}</div>
                )}
            </div>
            
            <div>
                <label className="text-[10px] font-bold text-gray-400 uppercase tracking-widest ml-1 mb-1 block">{t('profile.job_title')}</label>
                {isEditing ? (
                    <input 
                        value={jobTitle} 
                        onChange={e => setJobTitle(e.target.value)} 
                        className="w-full bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-700 rounded-xl p-3 outline-none focus:border-brand-yellow text-gray-900 dark:text-white transition-colors text-sm shadow-sm" 
                    />
                ) : (
                    <div className="text-gray-900 dark:text-white font-medium p-3 bg-gray-50 dark:bg-gray-700/50 rounded-xl border border-transparent">{jobTitle || 'Не указана'}</div>
                )}
            </div>
            
            <div>
                <label className="text-[10px] font-bold text-gray-400 uppercase tracking-widest ml-1 mb-1 block">{t('profile.company')}</label>
                {isEditing ? (
                    <input 
                        value={companyName} 
                        onChange={e => setCompanyName(e.target.value)} 
                        className="w-full bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-700 rounded-xl p-3 outline-none focus:border-brand-yellow text-gray-900 dark:text-white transition-colors text-sm shadow-sm" 
                    />
                ) : (
                    <div className="text-gray-900 dark:text-white font-medium p-3 bg-gray-50 dark:bg-gray-700/50 rounded-xl border border-transparent">{companyName || 'Не указана'}</div>
                )}
            </div>
            
            <div>
                <label className="text-[10px] font-bold text-gray-400 uppercase tracking-widest ml-1 mb-1 block">{t('auth.email')}</label>
                <div className="text-gray-500 font-medium p-3 bg-gray-50 dark:bg-gray-700/50 rounded-xl border border-transparent flex flex-wrap justify-between items-center gap-2">
                    <span className="break-all text-sm">{email}</span>
                    <span className="text-[10px] bg-green-100 dark:bg-green-900/30 text-green-600 dark:text-green-400 px-2 py-0.5 rounded-md uppercase font-bold whitespace-nowrap">Подтвержден</span>
                </div>
            </div>
            
            <div>
                <label className="text-[10px] font-bold text-gray-400 uppercase tracking-widest ml-1 mb-1 block">{t('catalog.filter_city')}</label>
                {isEditing ? (
                    <input 
                        value={city} 
                        onChange={e => setCity(e.target.value)} 
                        className="w-full bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-700 rounded-xl p-3 outline-none focus:border-brand-yellow text-gray-900 dark:text-white transition-colors text-sm shadow-sm" 
                    />
                ) : (
                    <div className="text-gray-900 dark:text-white font-medium p-3 bg-gray-50 dark:bg-gray-700/50 rounded-xl border border-transparent">{city || 'Не указан'}</div>
                )}
            </div>
            
            <div>
                <label className="text-[10px] font-bold text-gray-400 uppercase tracking-widest ml-1 mb-1 block">{t('profile.phone')}</label>
                {isEditing ? (
                    <input 
                        value={phone} 
                        onChange={e => setPhone(e.target.value)} 
                        placeholder="+7 (___) ___-__-__" 
                        className="w-full bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-700 rounded-xl p-3 outline-none focus:border-brand-yellow text-gray-900 dark:text-white transition-colors text-sm shadow-sm" 
                    />
                ) : (
                    <div className="text-gray-900 dark:text-white font-medium p-3 bg-gray-50 dark:bg-gray-700/50 rounded-xl border border-transparent">{phone || 'Не указан'}</div>
                )}
            </div>

            {/* Actions */}
            <div className="pt-4 flex gap-3">
                {isEditing ? (
                    <>
                    <Button variant="secondary" onClick={() => setIsEditing(false)} className="flex-1">{t('common.cancel')}</Button>
                    <Button variant="primary" onClick={handleSave} disabled={loading} className="flex-1">
                        {loading ? t('common.loading') : t('common.save')}
                    </Button>
                    </>
                ) : (
                    <Button variant="secondary" onClick={() => setIsEditing(true)} fullWidth>{t('profile.edit_profile')}</Button>
                )}
            </div>
            </div>
        </div>

        {/* Stats / Dashboard Button */}
        <div className="mt-6">
            <button 
                onClick={() => setViewMode('ANALYTICS')}
                className="w-full bg-gradient-to-r from-gray-900 to-gray-800 dark:from-gray-800 dark:to-gray-700 text-white p-6 rounded-[2rem] shadow-xl relative overflow-hidden group transition-transform active:scale-[0.98]"
            >
                <div className="absolute top-0 right-0 p-6 opacity-10 group-hover:opacity-20 transition-opacity">
                    <svg className="w-24 h-24 transform rotate-12" fill="currentColor" viewBox="0 0 24 24"><path d="M3 3v18h18v-2H5V3H3zm4 14h2v-4H7v4zm4 0h2V7h-2v10zm4 0h2v-7h-2v7z"/></svg>
                </div>
                <div className="relative z-10 text-left">
                    <h3 className="text-xl font-black mb-1">{isAdmin ? t('analytics.admin_panel') : t('analytics.my_stats')}</h3>
                    <p className="text-gray-400 text-sm font-medium">
                        {isAdmin ? t('analytics.admin_desc') : t('analytics.partner_desc')}
                    </p>
                    <div className="mt-4 inline-flex items-center gap-2 text-brand-yellow font-bold text-xs uppercase tracking-widest">
                        <span>{t('analytics.open')}</span>
                        <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M17 8l4 4m0 0l-4 4m4-4H3" /></svg>
                    </div>
                </div>
            </button>
        </div>
    </div>
  );
};