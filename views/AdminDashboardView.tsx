import React, { useState, useEffect } from 'react';
import { Button } from '../components/Button';
import { RentRequest, RequestStatus, User, Equipment, EquipmentType, WaybillData, MaintenanceRecord, UserRole } from '../types';
import { RentalTimer } from '../components/RentalTimer';
import { Tooltip } from '../components/Tooltip';
import { WaybillModal } from '../components/WaybillModal';
import { MaintenanceModal } from '../components/MaintenanceModal';
import { getAllProfiles, updateWaybillDataInDb } from '../services/supabase';

interface AdminDashboardViewProps {
  requests: RentRequest[];
  equipmentList: Equipment[];
  onStatusChange: (reqId: string, status: RequestStatus) => void;
  onUpdateEquipment: (item: Equipment) => Promise<void>;
}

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
    <div className="flex gap-2 mb-6 overflow-x-auto pb-2 no-scrollbar">
       {[
         { id: 'OVERVIEW', label: 'Обзор', icon: '📊' },
         { id: 'USERS', label: 'Пользователи', icon: '👥' },
         { id: 'MAINTENANCE', label: 'Обслуживание', icon: '🔧' },
         { id: 'WAYBILLS', label: 'Путевые листы', icon: '📄' },
       ].map(tab => (
         <button
           key={tab.id}
           onClick={() => setActiveTab(tab.id as any)}
           className={`
             flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-bold uppercase tracking-wider whitespace-nowrap transition-all border
             ${activeTab === tab.id
               ? 'bg-brand-yellow text-brand-dark border-brand-yellow shadow-lg shadow-brand-yellow/20'
               : 'bg-white dark:bg-gray-800 text-gray-500 dark:text-gray-400 border-gray-200 dark:border-gray-700 hover:bg-gray-100 dark:hover:bg-gray-700'}
           `}
         >
           <span>{tab.icon}</span> {tab.label}
         </button>
       ))}
    </div>
  );

  const renderOverview = () => (
    <div className="space-y-6">
        <div className="rounded-[2rem] p-8 shadow-xl relative overflow-hidden bg-gradient-to-br from-brand-yellow via-yellow-500 to-yellow-600 shadow-brand-yellow/20">
          <div className="relative z-10 text-white">
            <p className="font-bold text-xs uppercase tracking-wider opacity-80 mb-1">Общая выручка</p>
            <h3 className="text-5xl font-black tracking-tight mb-4 text-brand-dark">
              {totalMoney.toLocaleString()} <span className="text-3xl opacity-70">₸</span>
            </h3>
            <div className="flex items-center gap-2 text-sm font-bold bg-black/10 inline-flex px-3 py-1.5 rounded-lg text-white">
              <span>↗ Поступления</span>
              <span className="opacity-60 font-normal">за всё время</span>
            </div>
          </div>
          <div className="absolute -right-6 -bottom-10 text-9xl opacity-10 rotate-12 text-white">💰</div>
        </div>
        
        <div className="grid grid-cols-2 gap-4">
            <div className="bg-white dark:bg-gray-800 p-6 rounded-[2rem] border border-gray-200 dark:border-gray-700">
              <h4 className="text-3xl font-black text-gray-900 dark:text-white mb-1">{pendingCount}</h4>
              <p className="text-xs text-gray-500 uppercase font-bold">В ожидании</p>
            </div>
            <div className="bg-white dark:bg-gray-800 p-6 rounded-[2rem] border border-gray-200 dark:border-gray-700">
              <h4 className="text-3xl font-black text-gray-900 dark:text-white mb-1">{utilizationRate}%</h4>
              <p className="text-xs text-gray-500 uppercase font-bold">Загрузка парка</p>
            </div>
            <div className="bg-white dark:bg-gray-800 p-6 rounded-[2rem] border border-gray-200 dark:border-gray-700">
              <h4 className="text-3xl font-black text-gray-900 dark:text-white mb-1">{requests.length}</h4>
              <p className="text-xs text-gray-500 uppercase font-bold">Всего заявок</p>
            </div>
            <div className="bg-white dark:bg-gray-800 p-6 rounded-[2rem] border border-gray-200 dark:border-gray-700">
              <h4 className="text-3xl font-black text-gray-900 dark:text-white mb-1 text-red-500">{rejectedCount}</h4>
              <p className="text-xs text-gray-500 uppercase font-bold">Отклонено</p>
            </div>
        </div>
    </div>
  );

  const renderUsers = () => (
    <div className="space-y-4">
        {loadingUsers ? (
            <div className="text-center py-12 text-gray-500">Загрузка пользователей...</div>
        ) : (
            allUsers.map(u => {
                const whatsappLink = u.phone ? `https://wa.me/${u.phone.replace(/[^\d]/g, '')}` : '#';
                return (
                    <div key={u.id} className="bg-white dark:bg-gray-800 p-5 rounded-[1.5rem] border border-gray-200 dark:border-gray-700 flex items-start gap-4">
                        <div className="w-12 h-12 rounded-2xl bg-gray-100 dark:bg-gray-700 flex items-center justify-center text-lg font-bold text-gray-500 overflow-hidden flex-shrink-0">
                            {u.avatarUrl ? <img src={u.avatarUrl} className="w-full h-full object-cover" alt=""/> : u.name[0]}
                        </div>
                        <div className="flex-1 min-w-0">
                            <div className="flex justify-between items-start mb-1">
                                <h4 className="font-bold text-gray-900 dark:text-white text-base">{u.name}</h4>
                                <span className="px-2 py-0.5 bg-gray-100 dark:bg-gray-700 text-gray-500 dark:text-gray-400 text-[10px] font-black uppercase rounded-md">
                                    {u.role === UserRole.PARTNER ? 'Партнер' : 'Админ'}
                                </span>
                            </div>
                            <div className="text-sm text-gray-500 mb-2">
                                {u.jobTitle ? <span className="font-bold text-gray-700 dark:text-gray-300">{u.jobTitle}</span> : 'Должность не указана'} • {u.companyName || 'Компания не указана'}
                            </div>
                            <div className="text-xs text-gray-400 mb-2 flex items-center gap-1">
                                <svg xmlns="http://www.w3.org/2000/svg" className="w-3 h-3" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" /><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" /></svg>
                                {u.city || 'Город не указан'}
                            </div>
                            <div className="flex gap-2 text-xs">
                                <a href={`mailto:${u.email}`} className="text-brand-yellow hover:underline">{u.email}</a>
                                {u.phone && <a href={`tel:${u.phone}`} className="text-gray-400 hover:text-white">{u.phone}</a>}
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
        <div className="space-y-4">
            <div className="text-xs text-gray-400 uppercase font-bold px-1 mb-2">Нажмите для обновления статуса ТО</div>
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
                        className="bg-white dark:bg-gray-800 p-5 rounded-3xl border border-gray-200 dark:border-gray-700 flex justify-between items-center cursor-pointer hover:border-brand-yellow/50 transition-all"
                    >
                        <div className="flex items-center gap-4">
                            <div className={`w-2 h-14 rounded-full ${isOverdue ? 'bg-red-500' : 'bg-green-500'}`}></div>
                            <div>
                                <h4 className="font-bold text-gray-900 dark:text-white text-base">{eq.name}</h4>
                                <div className="flex items-center gap-2 mt-1">
                                    <span className="text-[10px] text-gray-500 uppercase tracking-wider">{eq.type}</span>
                                    <span className="text-[10px] bg-gray-100 dark:bg-gray-700 px-2 py-0.5 rounded text-gray-500">{historyCount} записей</span>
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
  };

  const renderWaybills = () => {
    const approvedRequests = requests.filter(r => r.status === RequestStatus.APPROVED);
    return (
         <div className="space-y-4">
            <div className="text-xs text-gray-400 uppercase font-bold px-1 mb-2">Выберите заявку для формирования путевого листа</div>
            {approvedRequests.length === 0 ? (
                <div className="text-center py-12 opacity-50">Нет одобренных заявок</div>
            ) : (
                approvedRequests.map(req => (
                    <div 
                        key={req.id} 
                        onClick={() => setSelectedWaybillRequest(req)}
                        className="bg-white dark:bg-gray-800 p-5 rounded-3xl border border-gray-200 dark:border-gray-700 hover:border-brand-yellow cursor-pointer transition-all"
                    >
                        <div className="flex justify-between items-start mb-2">
                            <span className="text-[10px] font-black text-gray-400 uppercase tracking-widest">Заявка #{req.id.slice(-6)}</span>
                            <span className="bg-brand-yellow/10 text-brand-yellow px-3 py-1 rounded-lg text-[10px] font-bold uppercase">Создать ПЛ</span>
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

  return (
    <div className="pb-28 pt-6 px-4">
      <h2 className="text-3xl font-black text-gray-900 dark:text-white mb-6">Панель администратора</h2>
      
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
