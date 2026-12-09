import React, { useState, useEffect } from 'react';
import { Button } from '../components/Button';
import { RentRequest, RequestStatus, User, Equipment, EquipmentType, WaybillData, MaintenanceRecord, UserRole } from '../types';
import { RentalTimer } from '../components/RentalTimer';
import { Tooltip } from '../components/Tooltip';
import { WaybillModal } from '../components/WaybillModal';
import { MaintenanceModal } from '../components/MaintenanceModal';
import { getAllProfiles, updateWaybillDataInDb } from '../services/supabase';
import { Icons } from '../components/Icons';

interface AdminDashboardViewProps {
  requests: RentRequest[];
  equipmentList: Equipment[];
  onStatusChange: (reqId: string, status: RequestStatus) => void;
  onUpdateEquipment: (item: Equipment) => Promise<void>;
}

const TYPE_LABELS: Record<string, string> = {
  [EquipmentType.HEAVY]: 'ГПМ',
  [EquipmentType.LIGHT]: 'Спецтехника',
  [EquipmentType.CARS]: 'Машины',
};

// 1 запись, 2 записи, 5 записей
const pluralRecords = (n: number) => {
  const m10 = n % 10, m100 = n % 100;
  if (m10 === 1 && m100 !== 11) return 'запись';
  if (m10 >= 2 && m10 <= 4 && (m100 < 12 || m100 > 14)) return 'записи';
  return 'записей';
};

export const AdminDashboardView: React.FC<AdminDashboardViewProps> = ({ 
  requests, 
  equipmentList, 
  onStatusChange, 
  onUpdateEquipment 
}) => {
  const [activeTab, setActiveTab] = useState<'OVERVIEW' | 'USERS' | 'MAINTENANCE' | 'WAYBILLS'>('OVERVIEW');
  
  // Users Tab State
  const [allUsers, setAllUsers] = useState<User[]>([]);
  const [loadingUsers, setLoadingUsers] = useState(false);

  // Waybill State
  const [selectedWaybillRequest, setSelectedWaybillRequest] = useState<RentRequest | null>(null);

  // Maintenance State
  const [editingMaintenance, setEditingMaintenance] = useState<Equipment | null>(null);

  // Fetch users when entering USERS or WAYBILLS tab
  useEffect(() => {
    if ((activeTab === 'USERS' || activeTab === 'WAYBILLS') && allUsers.length === 0) {
      const loadUsers = async () => {
        setLoadingUsers(true);
        const users = await getAllProfiles();
        setAllUsers(users);
        setLoadingUsers(false);
      };
      loadUsers();
    }
  }, [activeTab, allUsers.length]);

  // --- LOGIC HANDLERS ---

  const handleWaybillSave = async (data: WaybillData) => {
    if (!selectedWaybillRequest) return;
    try {
        await updateWaybillDataInDb(selectedWaybillRequest.id, data);
        
        // Update local state to reflect changes immediately
        const updatedRequest = { ...selectedWaybillRequest, waybillData: data };
        setSelectedWaybillRequest(updatedRequest);
        
        // Also update the main requests list to keep it in sync
        // (Though realtime subscription in App.tsx should handle this eventually)
        const updatedRequests = requests.map(r => 
            r.id === selectedWaybillRequest.id ? { ...r, waybillData: data } : r
        );
        // Note: We can't update props, but the App parent will handle the realtime update.
        // We update selectedWaybillRequest so the modal shows new data if kept open (though we usually close it or show success)
        
    } catch (e) {
        console.error(e);
        alert('Ошибка при сохранении данных путевого листа');
    }
  };

  const handleMaintenanceSave = async (date: string, description: string) => {
    if (!editingMaintenance) return;
    try {
        const newRecord: MaintenanceRecord = {
          date: new Date(date).toISOString(),
          description: description || 'Плановое обслуживание'
        };

        const updatedHistory = [newRecord, ...(editingMaintenance.maintenanceHistory || [])];

        await onUpdateEquipment({
            ...editingMaintenance,
            lastMaintenanceDate: new Date(date).toISOString(),
            maintenanceHistory: updatedHistory
        });
        
        setEditingMaintenance(null);
    } catch (e) {
        console.error(e);
        alert('Не удалось обновить дату ТО');
    }
  };

  // --- ANALYTICS ---
  const approvedRequests = requests.filter(r => r.status === RequestStatus.APPROVED);
  const totalMoney = approvedRequests.reduce((sum, r) => sum + r.totalPrice, 0);
  const pendingCount = requests.filter(r => r.status === RequestStatus.PENDING).length;
  const rejectedCount = requests.filter(r => r.status === RequestStatus.REJECTED).length;
  const activeRentalsCount = requests.filter(r => 
      r.status === RequestStatus.APPROVED && 
      new Date(r.startDate) <= new Date() && 
      new Date(r.endDate) >= new Date()
  ).length;
  const utilizationRate = equipmentList.length > 0 
      ? Math.round((activeRentalsCount / equipmentList.length) * 100) 
      : 0;

  // --- RENDERERS ---

  const renderTabs = () => (
    <div className="-mx-4 px-4 sm:mx-0 sm:px-0 overflow-x-auto no-scrollbar mb-6">
      <div className="segmented" role="tablist">
       {[
         { id: 'OVERVIEW', label: 'Обзор', icon: Icons.Catalog },
         { id: 'USERS', label: 'Пользователи', icon: Icons.User },
         { id: 'MAINTENANCE', label: 'Обслуживание', icon: Icons.Wrench },
         { id: 'WAYBILLS', label: 'Путевые листы', icon: Icons.Requests },
       ].map(tab => {
         const Icon = tab.icon;
         const active = activeTab === tab.id;
         return (
           <button
             key={tab.id}
             role="tab"
             aria-selected={active}
             onClick={() => setActiveTab(tab.id as any)}
             className={`segmented-item h-9 whitespace-nowrap ${active ? 'segmented-item-active' : ''}`}
           >
             <Icon size={16} /> {tab.label}
           </button>
         );
       })}
      </div>
    </div>
  );

  const StatCard = ({ value, label, tone = 'default', icon: Icon }: { value: React.ReactNode; label: string; tone?: 'default' | 'warning' | 'error' | 'success'; icon: React.FC<any> }) => {
    const toneCls = {
      default: 'bg-gray-100 text-gray-600 dark:bg-white/[0.06] dark:text-gray-300',
      warning: 'bg-warning/10 text-warning',
      error: 'bg-error/10 text-error',
      success: 'bg-success/10 text-success',
    }[tone];
    return (
      <div className="card p-4 sm:p-5">
        <span className={`w-9 h-9 rounded-xl flex items-center justify-center mb-3 ${toneCls}`}><Icon size={18} /></span>
        <div className="text-2xl sm:text-3xl font-bold text-gray-900 dark:text-gray-100 tabular leading-none">{value}</div>
        <p className="text-sm text-gray-500 dark:text-gray-400 mt-1.5 mb-0">{label}</p>
      </div>
    );
  };

  const renderOverview = () => (
    <div className="space-y-4">
        <div className="rounded-3xl p-6 sm:p-8 relative overflow-hidden bg-gray-950 text-white border border-gray-800 dark:bg-surface dark:border-white/[0.07]">
          <div className="absolute -top-24 -right-24 w-72 h-72 rounded-full bg-brand-yellow-500/20 blur-3xl" />
          <div
            className="absolute bottom-0 inset-x-0 h-1.5 opacity-80"
            style={{ backgroundImage: 'repeating-linear-gradient(-45deg, #FFCC00 0 10px, transparent 10px 20px)' }}
          />
          <div className="relative z-10">
            <p className="text-sm text-white/60 mb-1">Общая выручка</p>
            <div className="text-4xl sm:text-5xl font-bold tracking-tight mb-4 tabular">
              {totalMoney.toLocaleString('ru-RU')} <span className="text-3xl text-brand-yellow-500">₸</span>
            </div>
            <span className="inline-flex items-center gap-2 text-xs font-medium bg-white/10 px-2.5 py-1 rounded-full">
              Поступления <span className="text-white/50">· за всё время</span>
            </span>
          </div>
        </div>

        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
            <StatCard value={pendingCount} label="В ожидании" tone="warning" icon={Icons.Clock} />
            <StatCard value={`${utilizationRate}%`} label="Загрузка парка" tone="success" icon={Icons.Truck} />
            <StatCard value={requests.length} label="Всего заявок" icon={Icons.Requests} />
            <StatCard value={rejectedCount} label="Отклонено" tone="error" icon={Icons.XCircle} />
        </div>
    </div>
  );

  const renderUsers = () => (
    <div className="grid grid-cols-1 xl:grid-cols-2 gap-3">
        {loadingUsers ? (
            <div className="xl:col-span-2 text-center py-12 text-sm text-gray-500">Загрузка пользователей…</div>
        ) : (
            allUsers.map(u => {
                const whatsappLink = u.phone ? `https://wa.me/${u.phone.replace(/[^\d]/g, '')}` : '#';
                return (
                    <div key={u.id} className="card p-4 sm:p-5 flex items-start gap-4">
                        <div className="w-11 h-11 rounded-full bg-brand-yellow-100 text-brand-yellow-800 dark:bg-brand-yellow-500/15 dark:text-brand-yellow-400 flex items-center justify-center text-base font-semibold overflow-hidden flex-shrink-0">
                            {u.avatarUrl ? <img src={u.avatarUrl} className="w-full h-full object-cover" alt=""/> : u.name[0]}
                        </div>
                        <div className="flex-1 min-w-0">
                            <div className="flex justify-between items-start mb-1">
                                <h4 className="font-semibold text-gray-900 dark:text-gray-100 text-base m-0">{u.name}</h4>
                                <span className={`badge ${u.role === UserRole.PARTNER ? 'badge-neutral' : 'badge-warning'}`}>
                                    {u.role === UserRole.PARTNER ? 'Партнер' : 'Админ'}
                                </span>
                            </div>
                            <div className="text-sm text-gray-500 mb-2">
                                {u.jobTitle ? <span className="font-medium text-gray-700 dark:text-gray-300">{u.jobTitle}</span> : 'Должность не указана'} · {u.companyName || 'Компания не указана'}
                            </div>
                            <div className="text-xs text-gray-400 mb-2 flex items-center gap-1">
                                <svg xmlns="http://www.w3.org/2000/svg" className="w-3 h-3" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" /><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" /></svg>
                                {u.city || 'Город не указан'}
                            </div>
                            <div className="flex gap-2 text-xs">
                                <a href={`mailto:${u.email}`} className="text-accent hover:underline">{u.email}</a>
                                {u.phone && <a href={`tel:${u.phone}`} className="text-gray-500 hover:text-gray-900 dark:hover:text-white">{u.phone}</a>}
                            </div>
                        </div>
                    </div>
                );
            })
        )}
    </div>
  );

  const renderMaintenance = () => {
    const sortedEquipment = [...equipmentList].sort((a, b) => {
        if (!a.lastMaintenanceDate) return -1;
        if (!b.lastMaintenanceDate) return 1;
        return new Date(a.lastMaintenanceDate).getTime() - new Date(b.lastMaintenanceDate).getTime();
    });

    return (
        <div className="grid grid-cols-1 xl:grid-cols-2 gap-3">
            <p className="xl:col-span-2 text-sm text-gray-500 mb-1">Нажмите на технику, чтобы отметить ТО</p>
            {sortedEquipment.map(eq => {
                const lastMaint = eq.lastMaintenanceDate ? new Date(eq.lastMaintenanceDate) : null;
                const diffTime = lastMaint ? Math.abs(new Date().getTime() - lastMaint.getTime()) : 0;
                const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
                const isOverdue = diffDays > 90;
                const historyCount = eq.maintenanceHistory?.length || 0;

                return (
                    <div 
                        key={eq.id} 
                        onClick={() => setEditingMaintenance(eq)}
                        className="card-interactive p-4 sm:p-5 flex justify-between items-center cursor-pointer"
                    >
                        <div className="flex items-center gap-4">
                            <div className={`w-1 self-stretch rounded-full ${isOverdue ? 'bg-error' : 'bg-success'}`}></div>
                            <div>
                                <h4 className="font-semibold text-gray-900 dark:text-gray-100 text-base m-0">{eq.name}</h4>
                                <div className="flex items-center gap-2 mt-1">
                                    <span className="text-xs text-gray-500 ">{TYPE_LABELS[eq.type] || eq.type}</span>
                                    <span className="badge badge-neutral">{historyCount} {pluralRecords(historyCount)}</span>
                                </div>
                            </div>
                        </div>
                        <div className="text-right pl-4">
                            <p className="text-xs text-gray-500 mb-0.5">Последнее ТО</p>
                            <p className={`text-base font-semibold tabular m-0 ${isOverdue ? 'text-error' : 'text-gray-900 dark:text-gray-100'}`}>
                                {lastMaint ? lastMaint.toLocaleDateString('ru-RU') : '—'}
                            </p>
                        </div>
                    </div>
                );
            })}
        </div>
    );
  };

  const renderWaybills = () => {
    const approvedRequests = requests.filter(r => r.status === RequestStatus.APPROVED);
    return (
         <div className="grid grid-cols-1 xl:grid-cols-2 gap-3">
            <p className="xl:col-span-2 text-sm text-gray-500 mb-1">Выберите заявку, чтобы сформировать путевой лист</p>
            {approvedRequests.length === 0 ? (
                <div className="empty-state py-12 xl:col-span-2"><p className="text-sm text-gray-500 m-0">Нет одобренных заявок</p></div>
            ) : (
                approvedRequests.map(req => (
                    <div 
                        key={req.id} 
                        onClick={() => setSelectedWaybillRequest(req)}
                        className="card-interactive p-4 sm:p-5 cursor-pointer"
                    >
                        <div className="flex justify-between items-start mb-2">
                            <span className="text-xs text-gray-500 tabular">Заявка #{req.id.slice(-6).toUpperCase()}</span>
                            {req.waybillData ? (
                                <span className="badge badge-success">Путевой лист заполнен</span>
                            ) : (
                                <span className="badge badge-warning">Создать путевой лист</span>
                            )}
                        </div>
                        <h4 className="font-semibold text-gray-900 dark:text-gray-100 text-base mb-1">{req.equipmentName}</h4>
                        <div className="flex justify-between items-center text-sm text-gray-500 dark:text-gray-400">
                            <span>{req.userName}</span>
                            <span>{new Date(req.startDate).toLocaleDateString('ru-RU')}</span>
                        </div>
                    </div>
                ))
            )}
         </div>
    );
  };

  return (
    <div>
      <h1 className="page-title mb-5">Панель администратора</h1>
      
      {renderTabs()}

      <div className="animate-fade-in">
        {activeTab === 'OVERVIEW' && renderOverview()}
        {activeTab === 'USERS' && renderUsers()}
        {activeTab === 'MAINTENANCE' && renderMaintenance()}
        {activeTab === 'WAYBILLS' && renderWaybills()}
      </div>

      {selectedWaybillRequest && (
        <WaybillModal 
          request={selectedWaybillRequest}
          equipment={equipmentList.find(e => e.id === selectedWaybillRequest.equipmentId)}
          customer={allUsers.find(u => u.id === selectedWaybillRequest.userId)}
          onClose={() => setSelectedWaybillRequest(null)}
          onSave={handleWaybillSave}
        />
      )}

      {editingMaintenance && (
        <MaintenanceModal 
          equipment={editingMaintenance}
          onClose={() => setEditingMaintenance(null)}
          onSave={handleMaintenanceSave}
        />
      )}
    </div>
  );
};
