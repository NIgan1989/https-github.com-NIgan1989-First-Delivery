
import React, { useState, useEffect } from 'react';
import { Button } from '../components/Button';
import { User, UserRole, RentRequest, RequestStatus, EquipmentType, Equipment, MaintenanceRecord, WaybillData } from '../types';
import { updateProfile, getAllProfiles, updateEquipmentInDb, updateWaybillDataInDb } from '../services/supabase';
import { Tooltip } from '../components/Tooltip';
import { WaybillModal } from '../components/WaybillModal';

interface ProfileViewProps {
  user: User | null;
  onLogout: () => void;
  onUpdateUser: (user: User) => void;
  requests?: RentRequest[];
  equipmentList?: Equipment[];
  onNavigate?: (view: string) => void; // Added onNavigate prop
}

export const ProfileView: React.FC<ProfileViewProps> = ({ user, onLogout, onUpdateUser, requests = [], equipmentList = [], onNavigate }) => {
  const [viewMode, setViewMode] = useState<'PROFILE' | 'ANALYTICS'>('PROFILE');
  const [isEditing, setIsEditing] = useState(false);
  const [loading, setLoading] = useState(false);
  
  // Form State
  const [name, setName] = useState('');
  const [companyName, setCompanyName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [avatar, setAvatar] = useState<string | undefined>(undefined);

  // Admin Dashboard State
  const [activeTab, setActiveTab] = useState<'OVERVIEW' | 'USERS' | 'MAINTENANCE' | 'WAYBILLS'>('OVERVIEW');
  const [allUsers, setAllUsers] = useState<User[]>([]);

  // Waybill State
  const [selectedWaybillRequest, setSelectedWaybillRequest] = useState<RentRequest | null>(null);

  // Maintenance Edit State
  const [editingMaintenance, setEditingMaintenance] = useState<Equipment | null>(null);
  const [maintenanceDate, setMaintenanceDate] = useState('');
  const [maintenanceNote, setMaintenanceNote] = useState('');

  const isAdmin = user?.role === UserRole.ADMIN;

  useEffect(() => {
    if (user) {
      setName(user.name);
      setCompanyName(user.companyName || '');
      setPhone(user.phone || '');
      setEmail(user.email || '');
      setAvatar(user.avatarUrl);
    }
  }, [user, isEditing]);

  // Fetch users when needed for admin tabs
  useEffect(() => {
    if (isAdmin && (activeTab === 'USERS' || activeTab === 'WAYBILLS') && allUsers.length === 0) {
        fetchAllUsers();
    }
  }, [activeTab, isAdmin, allUsers.length]);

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
        avatarUrl: avatar
      };
      
      await updateProfile(user.id, updates);
      
      onUpdateUser({
        ...user,
        ...updates
      });
      setIsEditing(false);
    } catch (error) {
      console.error("Save profile error:", error);
      alert("Не удалось сохранить профиль");
    } finally {
      setLoading(false);
    }
  };

  const fetchAllUsers = async () => {
      const users = await getAllProfiles();
      setAllUsers(users);
  };

  const openMaintenanceModal = (eq: Equipment) => {
    setEditingMaintenance(eq);
    const dateStr = new Date().toISOString().split('T')[0];
    setMaintenanceDate(dateStr);
    setMaintenanceNote('');
  };

  const saveMaintenance = async () => {
    if (!editingMaintenance || !maintenanceDate) return;
    setLoading(true);
    try {
        const newRecord: MaintenanceRecord = {
          date: new Date(maintenanceDate).toISOString(),
          description: maintenanceNote || 'Плановое обслуживание'
        };

        const updatedHistory = [newRecord, ...(editingMaintenance.maintenanceHistory || [])];

        await updateEquipmentInDb({
            ...editingMaintenance,
            lastMaintenanceDate: new Date(maintenanceDate).toISOString(),
            maintenanceHistory: updatedHistory
        });
        
        setEditingMaintenance(null);
    } catch (e) {
        alert('Не удалось обновить дату ТО');
    } finally {
        setLoading(false);
    }
  };

  const handleWaybillSave = async (data: WaybillData) => {
      if (!selectedWaybillRequest) return;
      try {
          await updateWaybillDataInDb(selectedWaybillRequest.id, data);
      } catch (e) {
          console.error(e);
          alert('Ошибка при сохранении данных путевого листа');
      }
  };

  // --- ANALYTICS RENDER FUNCTIONS ---
  
  const relevantRequests = isAdmin 
    ? requests 
    : requests.filter(r => r.userId === user?.id);

  const approvedRequests = relevantRequests.filter(r => r.status === RequestStatus.APPROVED);
  const totalMoney = approvedRequests.reduce((sum, r) => sum + r.totalPrice, 0);
  const pendingCount = relevantRequests.filter(r => r.status === RequestStatus.PENDING).length;
  const approvedCount = approvedRequests.length;
  const rejectedCount = relevantRequests.filter(r => r.status === RequestStatus.REJECTED).length;
  const averageOrder = approvedCount > 0 ? Math.round(totalMoney / approvedCount) : 0;

  // Utilization Rate
  const now = new Date();
  const activeRentals = requests.filter(r => 
      r.status === RequestStatus.APPROVED && 
      new Date(r.startDate) <= now && 
      new Date(r.endDate) >= now
  );
  const activeEquipmentIds = new Set(activeRentals.map(r => r.equipmentId));
  const utilizationRate = equipmentList.length > 0 
      ? Math.round((activeEquipmentIds.size / equipmentList.length) * 100) 
      : 0;

  const getFavoriteCategory = () => {
      if (approvedRequests.length === 0) return 'Нет данных';
      const counts: Record<string, number> = { [EquipmentType.HEAVY]: 0, [EquipmentType.LIGHT]: 0, [EquipmentType.CARS]: 0 };
      approvedRequests.forEach(r => { if (counts[r.equipmentType] !== undefined) counts[r.equipmentType]++ });
      const max = Object.entries(counts).reduce((a, b) => a[1] > b[1] ? a : b);
      
      switch(max[0]) {
          case EquipmentType.HEAVY: return 'ГПМ';
          case EquipmentType.LIGHT: return 'Спецтехника';
          case EquipmentType.CARS: return 'Машины';
          default: return 'Разное';
      }
  };

  const handleExportCSV = () => {
    const headers = ['ID Заявки', 'Заказчик', 'Техника', 'Начало аренды', 'Конец аренды', 'Сумма (тг)', 'Статус'];
    const escapeCsvField = (field: any) => {
      if (field === null || field === undefined) return '""';
      const stringField = String(field);
      return `"${stringField.replace(/"/g, '""')}"`;
    };

    const csvRows = [
      headers.map(escapeCsvField).join(';'),
      ...relevantRequests.map(r => {
        const statusText = r.status === RequestStatus.APPROVED ? 'Одобрено' : r.status === RequestStatus.REJECTED ? 'Отклонено' : 'В ожидании';
        return [
          r.id, 
          r.userName, 
          r.equipmentName, 
          new Date(r.startDate).toLocaleDateString() + ' ' + new Date(r.startDate).toLocaleTimeString(), 
          new Date(r.endDate).toLocaleDateString() + ' ' + new Date(r.endDate).toLocaleTimeString(), 
          r.totalPrice, 
          statusText
        ].map(escapeCsvField).join(';');
      })
    ];

    const csvContent = csvRows.join('\n');
    const blob = new Blob(["\uFEFF" + csvContent], { type: 'text/csv;charset=utf-8;' });
    
    const link = document.createElement("a");
    const url = URL.createObjectURL(blob);
    link.setAttribute("href", url);
    link.setAttribute("download", `first_delivery_report_${new Date().toISOString().split('T')[0]}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const renderTabs = () => (
      <div className="flex gap-2 mb-6 overflow-x-auto no-scrollbar">
          <button 
              onClick={() => setActiveTab('OVERVIEW')}
              className={`px-4 py-2 rounded-xl text-xs font-bold uppercase tracking-wider transition-colors whitespace-nowrap ${activeTab === 'OVERVIEW' ? 'bg-brand-yellow text-brand-dark' : 'bg-white dark:bg-gray-800 text-gray-500'}`}
          >
              Обзор
          </button>
          <button 
              onClick={() => setActiveTab('USERS')}
              className={`px-4 py-2 rounded-xl text-xs font-bold uppercase tracking-wider transition-colors whitespace-nowrap ${activeTab === 'USERS' ? 'bg-brand-yellow text-brand-dark' : 'bg-white dark:bg-gray-800 text-gray-500'}`}
          >
              Пользователи
          </button>
          <button 
              onClick={() => setActiveTab('MAINTENANCE')}
              className={`px-4 py-2 rounded-xl text-xs font-bold uppercase tracking-wider transition-colors whitespace-nowrap ${activeTab === 'MAINTENANCE' ? 'bg-brand-yellow text-brand-dark' : 'bg-white dark:bg-gray-800 text-gray-500'}`}
          >
              Обслуживание
          </button>
          <button 
              onClick={() => setActiveTab('WAYBILLS')}
              className={`px-4 py-2 rounded-xl text-xs font-bold uppercase tracking-wider transition-colors whitespace-nowrap ${activeTab === 'WAYBILLS' ? 'bg-brand-yellow text-brand-dark' : 'bg-white dark:bg-gray-800 text-gray-500'}`}
          >
              Путевые листы
          </button>
      </div>
  );

  const renderOverview = () => (
      <>
        <div className={`rounded-[2rem] p-6 shadow-xl relative overflow-hidden mb-6 ${isAdmin ? 'bg-gradient-to-br from-brand-yellow via-yellow-500 to-yellow-600 shadow-brand-yellow/20' : 'bg-gradient-to-br from-blue-500 via-blue-600 to-blue-700 shadow-blue-500/20'}`}>
          <div className="relative z-10 text-white">
            <p className="font-bold text-xs uppercase tracking-wider opacity-80 mb-1">
                {isAdmin ? 'Общая выручка' : 'Всего потрачено'}
            </p>
            <h3 className={`text-4xl font-black tracking-tight mb-4 ${isAdmin ? 'text-brand-dark' : 'text-white'}`}>
              {totalMoney.toLocaleString()} <span className="text-2xl opacity-70">₸</span>
            </h3>
            <div className="flex items-center gap-2 text-sm font-bold bg-black/10 inline-flex px-3 py-1.5 rounded-lg">
              <span>{isAdmin ? '↗ Поступления' : '↘ Расходы'}</span>
              <span className="opacity-60 font-normal">за всё время</span>
            </div>
          </div>
          <div className="absolute -right-6 -bottom-10 text-9xl opacity-10 rotate-12 text-white">
              {isAdmin ? '💰' : '💳'}
          </div>
        </div>
        
        <div className="grid grid-cols-2 gap-3 mb-6">
            <div className="bg-white dark:bg-gray-800 p-4 rounded-3xl border border-gray-200 dark:border-gray-700 shadow-sm dark:shadow-none">
              <div className="w-10 h-10 bg-orange-500/20 text-orange-500 dark:text-orange-400 rounded-xl flex items-center justify-center mb-3">
                <svg xmlns="http://www.w3.org/2000/svg" className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>
              </div>
              <h4 className="text-2xl font-black text-gray-900 dark:text-white">{pendingCount}</h4>
              <p className="text-xs text-gray-500 dark:text-gray-400 font-bold uppercase">В ожидании</p>
            </div>
            
            <div className="bg-white dark:bg-gray-800 p-4 rounded-3xl border border-gray-200 dark:border-gray-700 shadow-sm dark:shadow-none">
              <div className="w-10 h-10 bg-green-500/20 text-green-500 dark:text-green-400 rounded-xl flex items-center justify-center mb-3">
                {isAdmin ? (
                    <svg xmlns="http://www.w3.org/2000/svg" className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" /></svg>
                ) : (
                    <svg xmlns="http://www.w3.org/2000/svg" className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>
                )}
              </div>
              {isAdmin ? (
                  <>
                      <h4 className="text-2xl font-black text-gray-900 dark:text-white">{utilizationRate}%</h4>
                      <p className="text-xs text-gray-500 dark:text-gray-400 font-bold uppercase">Загрузка парка</p>
                  </>
              ) : (
                  <>
                      <h4 className="text-lg font-black text-gray-900 dark:text-white truncate">{getFavoriteCategory()}</h4>
                      <p className="text-[10px] text-gray-500 dark:text-gray-400 font-bold uppercase">Любимая категория</p>
                  </>
              )}
            </div>

            <div className="bg-white dark:bg-gray-800 p-4 rounded-3xl border border-gray-200 dark:border-gray-700 shadow-sm dark:shadow-none">
              <div className="w-10 h-10 bg-purple-500/20 text-purple-500 dark:text-purple-400 rounded-xl flex items-center justify-center mb-3">
                <svg xmlns="http://www.w3.org/2000/svg" className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 7h6m0 10v-3m-3 3h.01M9 17h.01M9 14h.01M12 14h.01M15 11h.01M12 11h.01M9 11h.01M7 21h10a2 2 0 002-2V5a2 2 0 00-2-2H7a2 2 0 00-2 2v14a2 2 0 002 2z" /></svg>
              </div>
              <h4 className="text-lg font-black text-gray-900 dark:text-white">{averageOrder.toLocaleString()} ₸</h4>
              <p className="text-[10px] text-gray-500 dark:text-gray-400 font-bold uppercase">Средний чек</p>
            </div>

            <div className="bg-white dark:bg-gray-800 p-4 rounded-3xl border border-gray-200 dark:border-gray-700 shadow-sm dark:shadow-none">
              <div className="w-10 h-10 bg-red-500/20 text-red-500 dark:text-red-400 rounded-xl flex items-center justify-center mb-3">
                <svg xmlns="http://www.w3.org/2000/svg" className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12" /></svg>
              </div>
              <h4 className="text-2xl font-black text-gray-900 dark:text-white">{rejectedCount}</h4>
              <p className="text-xs text-gray-500 dark:text-gray-400 font-bold uppercase">Отклонено</p>
            </div>
        </div>
      </>
  );

  const renderUsers = () => (
      <div className="space-y-4">
          {allUsers.length === 0 ? (
              <div className="text-center py-8 text-gray-500">Загрузка пользователей...</div>
          ) : (
              allUsers.map(u => {
                  const whatsappLink = u.phone 
                      ? `https://wa.me/${u.phone.replace(/[^\d]/g, '')}`
                      : '#';
                  
                  return (
                      <div key={u.id} className="bg-white dark:bg-gray-800 p-5 rounded-[1.5rem] border border-gray-200 dark:border-gray-700 flex items-start gap-4 transition-all hover:border-brand-yellow/30 shadow-sm dark:shadow-none">
                          <div className="w-12 h-12 rounded-2xl bg-gray-100 dark:bg-gray-700 flex items-center justify-center text-lg font-bold text-gray-500 overflow-hidden flex-shrink-0 mt-1">
                              {u.avatarUrl ? <img src={u.avatarUrl} className="w-full h-full object-cover" alt=""/> : u.name[0]}
                          </div>
                          
                          <div className="flex-1 min-w-0">
                              <div className="flex justify-between items-start mb-1">
                                  <h4 className="font-bold text-gray-900 dark:text-white text-base">{u.name}</h4>
                                  <span className="px-2 py-0.5 bg-gray-100 dark:bg-gray-700 text-gray-500 dark:text-gray-400 text-[10px] font-black uppercase rounded-md">
                                      {u.role === UserRole.PARTNER ? 'Партнер' : 'Админ'}
                                  </span>
                              </div>
                              
                              <div className="flex items-center gap-2 mb-3 bg-gray-50 dark:bg-gray-700/30 p-2 rounded-xl border border-gray-100 dark:border-gray-700/50">
                                  <div className="w-8 h-8 rounded-lg bg-brand-yellow/10 text-brand-yellow flex items-center justify-center">
                                      <span className="text-sm">🏢</span>
                                  </div>
                                  <div>
                                      <p className="text-[10px] text-gray-400 font-bold uppercase tracking-wider">Компания</p>
                                      <p className="text-sm font-bold text-gray-800 dark:text-gray-200 truncate">
                                          {u.companyName || <span className="text-gray-400 font-normal italic">Не указана</span>}
                                      </p>
                                  </div>
                              </div>

                              <div className="flex flex-col gap-1.5">
                                  <a href={`mailto:${u.email}`} className="text-xs text-gray-500 hover:text-brand-yellow transition-colors flex items-center gap-2 group">
                                      <div className="w-5 h-5 rounded-full bg-gray-100 dark:bg-gray-700 flex items-center justify-center group-hover:bg-brand-yellow/10">
                                          <svg className="w-3 h-3 text-gray-400 group-hover:text-brand-yellow" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z"/></svg>
                                      </div>
                                      {u.email}
                                  </a>
                                  
                                  <div className="flex items-center justify-between">
                                    {u.phone ? (
                                      <a href={`tel:${u.phone}`} className="text-xs text-gray-500 hover:text-brand-yellow transition-colors flex items-center gap-2 group">
                                          <div className="w-5 h-5 rounded-full bg-gray-100 dark:bg-gray-700 flex items-center justify-center group-hover:bg-brand-yellow/10">
                                              <svg className="w-3 h-3 text-gray-400 group-hover:text-brand-yellow" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M3 5a2 2 0 012-2h3.28a1 1 0 01.948.684l1.498 4.493a1 1 0 01-.502 1.21l-2.257 1.13a11.042 11.042 0 005.516 5.516l1.13-2.257a1 1 0 011.21-.502l4.493 1.498a1 1 0 01.684.949V19a2 2 0 01-2 2h-1C9.716 21 3 14.284 3 6V5z"/></svg>
                                          </div>
                                          {u.phone}
                                      </a>
                                    ) : (
                                      <div className="text-xs text-gray-400 flex items-center gap-2">
                                          <div className="w-5 h-5 rounded-full bg-gray-100 dark:bg-gray-700 flex items-center justify-center">
                                              <svg className="w-3 h-3 text-gray-300" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M3 5a2 2 0 012-2h3.28a1 1 0 01.948.684l1.498 4.493a1 1 0 01-.502 1.21l-2.257 1.13a11.042 11.042 0 005.516 5.516l1.13-2.257a1 1 0 011.21-.502l4.493 1.498a1 1 0 01.684.949V19a2 2 0 01-2 2h-1C9.716 21 3 14.284 3 6V5z"/></svg>
                                          </div>
                                          <span className="italic">Нет телефона</span>
                                      </div>
                                    )}
                                    
                                    <div className="flex gap-2">
                                      {u.phone && (
                                          <>
                                          <Tooltip content="Позвонить">
                                              <a href={`tel:${u.phone}`} className="w-8 h-8 rounded-full bg-gray-100 dark:bg-gray-700 text-gray-600 dark:text-gray-300 flex items-center justify-center hover:bg-gray-200 dark:hover:bg-gray-600 transition-colors">
                                                  <svg xmlns="http://www.w3.org/2000/svg" className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M3 5a2 2 0 012-2h3.28a1 1 0 01.948.684l1.498 4.493a1 1 0 01-.502 1.21l-2.257 1.13a11.042 11.042 0 005.516 5.516l1.13-2.257a1 1 0 011.21-.502l4.493 1.498a1 1 0 01.684.949V19a2 2 0 01-2 2h-1C9.716 21 3 14.284 3 6V5z" /></svg>
                                              </a>
                                          </Tooltip>
                                          <Tooltip content="Написать в WhatsApp">
                                              <a href={whatsappLink} target="_blank" rel="noopener noreferrer" className="w-8 h-8 rounded-full bg-green-500/10 text-green-600 dark:text-green-500 flex items-center justify-center hover:bg-green-500 hover:text-white transition-colors border border-green-500/20">
                                                  <svg xmlns="http://www.w3.org/2000/svg" className="w-4 h-4" fill="currentColor" viewBox="0 0 24 24">
                                                      <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413Z"/>
                                                  </svg>
                                               </a>
                                          </Tooltip>
                                          </>
                                      )}
                                    </div>
                                  </div>
                              </div>
                          </div>
                      </div>
                  );
              })
          )}
      </div>
  );

  const renderWaybills = () => {
      const approvedRequests = requests.filter(r => r.status === RequestStatus.APPROVED);

      return (
           <div className="space-y-4">
              <div className="text-xs text-gray-400 uppercase font-bold px-1 mb-2">
                  Выберите заявку для формирования путевого листа (Форма 4-п)
              </div>
              {approvedRequests.length === 0 ? (
                  <div className="text-center py-12 opacity-50">
                      <div className="text-4xl mb-3">📄</div>
                      <p className="text-sm font-bold text-gray-500">Нет одобренных заявок</p>
                  </div>
              ) : (
                  approvedRequests.map(req => (
                      <div 
                          key={req.id} 
                          onClick={() => setSelectedWaybillRequest(req)}
                          className="bg-white dark:bg-gray-800 p-5 rounded-3xl border border-gray-200 dark:border-gray-700 hover:border-brand-yellow cursor-pointer transition-all shadow-sm active:scale-[0.99]"
                      >
                          <div className="flex justify-between items-start mb-2">
                              <span className="text-[10px] font-black text-gray-400 uppercase tracking-widest">
                                  Заявка #{req.id.slice(-6).toUpperCase()}
                              </span>
                              <span className="bg-brand-yellow/10 text-brand-yellow px-3 py-1 rounded-lg text-[10px] font-bold uppercase">
                                  Создать ПЛ
                              </span>
                          </div>
                          <h4 className="font-bold text-gray-900 dark:text-white text-lg mb-1">{req.equipmentName}</h4>
                          <div className="flex justify-between items-center text-sm text-gray-500 dark:text-gray-400">
                              <span>{req.userName}</span>
                              <span>{new Date(req.startDate).toLocaleDateString()}</span>
                          </div>
                      </div>
                  ))
              )}
           </div>
      );
  };

  const renderMaintenance = () => {
      const sortedEquipment = [...equipmentList].sort((a, b) => {
          if (!a.lastMaintenanceDate) return -1;
          if (!b.lastMaintenanceDate) return 1;
          return new Date(a.lastMaintenanceDate).getTime() - new Date(b.lastMaintenanceDate).getTime();
      });

      return (
          <div className="space-y-4">
              <div className="text-xs text-gray-400 uppercase font-bold px-1">
                  Нажмите на технику для обновления статуса и просмотра истории
              </div>
              {sortedEquipment.map(eq => {
                  const lastMaint = eq.lastMaintenanceDate ? new Date(eq.lastMaintenanceDate) : null;
                  const diffTime = lastMaint ? Math.abs(new Date().getTime() - lastMaint.getTime()) : 0;
                  const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
                  const isOverdue = diffDays > 90; // Warning if over 3 months
                  const historyCount = eq.maintenanceHistory?.length || 0;

                  return (
                      <div 
                          key={eq.id} 
                          onClick={() => openMaintenanceModal(eq)}
                          className="bg-white dark:bg-gray-800 p-5 rounded-3xl border border-gray-200 dark:border-gray-700 flex justify-between items-center cursor-pointer hover:border-brand-yellow/50 transition-all active:scale-[0.98] shadow-sm dark:shadow-none"
                      >
                          <div className="flex items-center gap-4">
                              <div className={`w-2 h-14 rounded-full ${isOverdue ? 'bg-red-500 shadow-[0_0_10px_rgba(239,68,68,0.5)]' : 'bg-green-500 shadow-[0_0_10px_rgba(34,197,94,0.5)]'}`}></div>
                              <div>
                                  <h4 className="font-bold text-gray-900 dark:text-white text-base line-clamp-1">{eq.name}</h4>
                                  <p className="text-[10px] text-gray-500 uppercase tracking-wider mb-1">{eq.type}</p>
                                  <div className="inline-flex items-center px-2 py-0.5 rounded-lg bg-gray-100 dark:bg-gray-700 text-[10px] text-gray-500 dark:text-gray-400 font-bold">
                                     <span className="mr-1">📋</span> {historyCount} записей
                                  </div>
                              </div>
                          </div>
                          <div className="text-right pl-4">
                              <p className="text-[10px] text-gray-400 font-bold uppercase mb-1">Последнее ТО</p>
                              <p className={`text-lg font-black ${isOverdue ? 'text-red-500' : 'text-gray-900 dark:text-white'}`}>
                                  {lastMaint ? lastMaint.toLocaleDateString() : '—'}
                              </p>
                          </div>
                      </div>
                  );
              })}
          </div>
      );
  }

  // Normal Profile View
  return (
    <div className="pt-8 pb-24 px-4 max-w-2xl mx-auto">
        {/* Header */}
        <div className="flex justify-between items-end mb-8">
            <div>
            <h2 className="text-3xl font-black text-gray-900 dark:text-white">Профиль</h2>
            <p className="text-gray-500 text-sm">Управление аккаунтом</p>
            </div>
            <button onClick={onLogout} className="text-red-500 font-bold text-xs uppercase tracking-wider hover:bg-red-50 dark:hover:bg-red-900/20 px-3 py-2 rounded-xl transition-colors">
            Выйти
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
                        <span className="text-white text-xs font-bold uppercase">Изменить</span>
                        <input type="file" className="hidden" accept="image/*" onChange={handleAvatarChange} />
                    </label>
                )}
            </div>
            {!isEditing && (
                <div className="mt-4 text-center">
                    <h3 className="text-xl font-bold text-gray-900 dark:text-white">{name}</h3>
                    <p className="text-brand-yellow font-bold text-xs uppercase tracking-wider mt-1">{isAdmin ? 'Администратор' : 'Партнер'}</p>
                </div>
            )}
            </div>

            {/* Form */}
            <div className="space-y-5">
            <div>
                <label className="text-[10px] font-bold text-gray-400 uppercase tracking-widest ml-1 mb-1 block">Имя</label>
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
                <label className="text-[10px] font-bold text-gray-400 uppercase tracking-widest ml-1 mb-1 block">Компания</label>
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
                <label className="text-[10px] font-bold text-gray-400 uppercase tracking-widest ml-1 mb-1 block">Email</label>
                <div className="text-gray-500 font-medium p-3 bg-gray-50 dark:bg-gray-700/50 rounded-xl border border-transparent flex justify-between items-center">
                    {email}
                    <span className="text-[10px] bg-green-100 dark:bg-green-900/30 text-green-600 dark:text-green-400 px-2 py-0.5 rounded-md uppercase font-bold">Подтвержден</span>
                </div>
            </div>
            
            <div>
                <label className="text-[10px] font-bold text-gray-400 uppercase tracking-widest ml-1 mb-1 block">Телефон</label>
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
                    <Button variant="secondary" onClick={() => setIsEditing(false)} className="flex-1">Отмена</Button>
                    <Button variant="primary" onClick={handleSave} disabled={loading} className="flex-1">
                        {loading ? 'Сохранение...' : 'Сохранить'}
                    </Button>
                    </>
                ) : (
                    <Button variant="secondary" onClick={() => setIsEditing(true)} fullWidth>Редактировать профиль</Button>
                )}
            </div>
            </div>
        </div>

        {/* Stats / Dashboard Button */}
        <div className="mt-6">
            <button 
                onClick={() => {
                   if (isAdmin && onNavigate) {
                       onNavigate('admin_dashboard');
                   } else {
                       setViewMode('ANALYTICS');
                   }
                }}
                className="w-full bg-gradient-to-r from-gray-900 to-gray-800 dark:from-gray-800 dark:to-gray-700 text-white p-6 rounded-[2rem] shadow-xl relative overflow-hidden group transition-transform active:scale-[0.98]"
            >
                <div className="absolute top-0 right-0 p-6 opacity-10 group-hover:opacity-20 transition-opacity">
                    <svg className="w-24 h-24 transform rotate-12" fill="currentColor" viewBox="0 0 24 24"><path d="M3 3v18h18v-2H5V3H3zm4 14h2v-4H7v4zm4 0h2V7h-2v10zm4 0h2v-7h-2v7z"/></svg>
                </div>
                <div className="relative z-10 text-left">
                    <h3 className="text-xl font-black mb-1">{isAdmin ? 'Панель администратора' : 'Моя статистика'}</h3>
                    <p className="text-gray-400 text-sm font-medium">
                        {isAdmin ? 'Управление заявками и пользователями' : 'История заказов и аналитика'}
                    </p>
                    <div className="mt-4 inline-flex items-center gap-2 text-brand-yellow font-bold text-xs uppercase tracking-widest">
                        <span>Открыть</span>
                        <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M17 8l4 4m0 0l-4 4m4-4H3" /></svg>
                    </div>
                </div>
            </button>
        </div>
    </div>
  );
};
