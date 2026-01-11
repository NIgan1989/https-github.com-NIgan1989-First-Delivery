import React from 'react';
import { Equipment, EquipmentType } from '../types';
import { Tooltip } from '../components/Tooltip';
import { useLanguage } from '../context/LanguageContext';

interface AdminEquipmentViewProps {
  equipmentList: Equipment[];
  onAddClick: () => void;
  onEditClick: (eq: Equipment) => void;
  onToggleAvailability: (id: string, currentStatus: boolean) => void;
  onDeleteEquipment: (id: string) => void;
}

export const AdminEquipmentView: React.FC<AdminEquipmentViewProps> = ({ 
  equipmentList, 
  onAddClick, 
  onEditClick, 
  onToggleAvailability, 
  onDeleteEquipment 
}) => {
  const { t } = useLanguage();

  // Filter lists
  const heavyEquipment = equipmentList.filter(eq => eq.type === EquipmentType.HEAVY);
  const lightEquipment = equipmentList.filter(eq => eq.type === EquipmentType.LIGHT);
  const carsEquipment = equipmentList.filter(eq => eq.type === EquipmentType.CARS);

  const getTypeName = (type: EquipmentType) => {
      switch(type) {
          case EquipmentType.HEAVY: return t('catalog.category_heavy');
          case EquipmentType.LIGHT: return t('catalog.category_light');
          case EquipmentType.CARS: return t('catalog.category_cars');
          default: return '';
      }
  };

  const renderEquipmentCard = (eq: Equipment) => (
    <div key={eq.id} className="group flex gap-4 items-center bg-white dark:bg-gray-800 p-3 rounded-2xl border border-gray-200 dark:border-gray-700 shadow-sm dark:shadow-none relative overflow-hidden transition-all hover:bg-gray-50 dark:hover:bg-gray-750">
      {!eq.isAvailable && <div className="absolute left-0 top-0 bottom-0 w-1.5 bg-red-500"></div>}
      
      <img 
        src={eq.imageUrl} 
        alt="" 
        className={`w-20 h-20 rounded-xl object-cover bg-gray-100 dark:bg-gray-700 transition-all ${!eq.isAvailable ? 'grayscale opacity-60' : ''}`}
      />
      
      <div className="flex-1 min-w-0">
        <p className="font-bold text-gray-900 dark:text-gray-100 truncate">{eq.name}</p>
        <p className="text-xs text-gray-500 dark:text-gray-400 mt-1 flex items-center gap-2">
          <span className="bg-gray-100 dark:bg-gray-700 px-2 py-0.5 rounded-md">{getTypeName(eq.type)}</span> 
          <span>{eq.pricePerHour.toLocaleString()} {t('catalog.per_hour')}</span>
        </p>
      </div>

      <div className="flex flex-col items-end gap-2 pl-2 z-10">
          {/* Availability Toggle */}
          <Tooltip content={eq.isAvailable ? t('admin_equipment.make_unavailable') : t('admin_equipment.make_available')} position="left">
            <button 
                type="button"
                onClick={(e) => { e.stopPropagation(); onToggleAvailability(eq.id, eq.isAvailable); }}
                className={`w-12 h-7 rounded-full transition-all relative focus:outline-none shadow-inner ${eq.isAvailable ? 'bg-green-500 dark:bg-green-600' : 'bg-gray-300 dark:bg-gray-600'}`}
            >
                <div className={`w-5 h-5 bg-white rounded-full shadow-md absolute top-1 transition-all duration-300 ${eq.isAvailable ? 'left-6' : 'left-1'}`}></div>
            </button>
          </Tooltip>

          <div className="flex gap-2">
            {/* Edit Button */}
            <Tooltip content={t('admin_equipment.edit')}>
                <button 
                type="button"
                onClick={(e) => { e.stopPropagation(); onEditClick(eq); }}
                className="p-1.5 text-gray-500 dark:text-gray-400 hover:text-white bg-gray-100 dark:bg-gray-700/50 hover:bg-gray-700 rounded-lg transition-colors"
                >
                <svg xmlns="http://www.w3.org/2000/svg" className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15.232 5.232l3.536 3.536m-2.036-5.036a2.5 2.5 0 113.536 3.536L6.5 21.036H3v-3.572L16.732 3.732z" />
                </svg>
                </button>
            </Tooltip>
            {/* Delete Button */}
            <Tooltip content={t('admin_equipment.delete')}>
                <button 
                type="button"
                onClick={(e) => { e.stopPropagation(); onDeleteEquipment(eq.id); }}
                className="p-1.5 text-red-500 dark:text-red-400 hover:text-white bg-red-50 dark:bg-red-900/20 hover:bg-red-600 rounded-lg transition-colors cursor-pointer"
                >
                <svg xmlns="http://www.w3.org/2000/svg" className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                </svg>
                </button>
            </Tooltip>
          </div>
      </div>
    </div>
  );

  return (
    <div className="pb-28 pt-6 px-4 relative min-h-screen">
      <div className="flex justify-between items-center mb-6">
        <h2 className="text-3xl font-black text-gray-900 dark:text-white">{t('admin_equipment.title')}</h2>
      </div>

      {/* Floating Action Button for Adding */}
      <button
        onClick={onAddClick}
        className="fixed bottom-24 right-6 w-14 h-14 bg-brand-yellow text-brand-dark rounded-full shadow-lg flex items-center justify-center text-2xl font-bold hover:scale-110 transition-transform z-50"
      >
        <svg xmlns="http://www.w3.org/2000/svg" className="w-8 h-8" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 4v16m8-8H4" />
        </svg>
      </button>

      {/* Sections */}
      <div>
        {/* ГПМ */}
        <div className="flex items-center gap-3 mb-4 mt-4">
           <div className="h-px bg-gray-200 dark:bg-gray-700 flex-1"></div>
           <h3 className="text-xl font-bold text-gray-900 dark:text-white uppercase tracking-wider flex items-center gap-2">
             <span>🏗️</span> {t('catalog.category_heavy')}
           </h3>
           <div className="h-px bg-gray-200 dark:bg-gray-700 flex-1"></div>
        </div>
        <div className="space-y-4">
          {heavyEquipment.length > 0 ? (
            heavyEquipment.map(renderEquipmentCard)
          ) : (
             <p className="text-center text-gray-500 text-sm py-4">{t('admin_equipment.list_empty')}</p>
          )}
        </div>

        {/* Спецтехника */}
        <div className="flex items-center gap-3 mb-4 mt-10">
           <div className="h-px bg-gray-200 dark:bg-gray-700 flex-1"></div>
           <h3 className="text-xl font-bold text-gray-900 dark:text-white uppercase tracking-wider flex items-center gap-2">
             <span>🚜</span> {t('catalog.category_light')}
           </h3>
           <div className="h-px bg-gray-200 dark:bg-gray-700 flex-1"></div>
        </div>
        <div className="space-y-4">
          {lightEquipment.length > 0 ? (
            lightEquipment.map(renderEquipmentCard)
          ) : (
             <p className="text-center text-gray-500 text-sm py-4">{t('admin_equipment.list_empty')}</p>
          )}
        </div>

        {/* Машины */}
        <div className="flex items-center gap-3 mb-4 mt-10">
           <div className="h-px bg-gray-200 dark:bg-gray-700 flex-1"></div>
           <h3 className="text-xl font-bold text-gray-900 dark:text-white uppercase tracking-wider flex items-center gap-2">
             <span>🛻</span> {t('catalog.category_cars')}
           </h3>
           <div className="h-px bg-gray-200 dark:bg-gray-700 flex-1"></div>
        </div>
        <div className="space-y-4">
          {carsEquipment.length > 0 ? (
            carsEquipment.map(renderEquipmentCard)
          ) : (
             <p className="text-center text-gray-500 text-sm py-4">{t('admin_equipment.list_empty')}</p>
          )}
        </div>
      </div>
    </div>
  );
};
