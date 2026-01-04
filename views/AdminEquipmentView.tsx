import React, { useState } from 'react';
import { Button } from '../components/Button';
import { Equipment, EquipmentType } from '../types';
import { Tooltip } from '../components/Tooltip';
import { useLanguage } from '../context/LanguageContext';

interface AdminEquipmentViewProps {
  equipmentList: Equipment[];
  onAddEquipment: (item: Omit<Equipment, 'id'>) => void;
  onUpdateEquipment: (item: Equipment) => void;
  onToggleAvailability: (id: string, currentStatus: boolean) => void;
  onDeleteEquipment: (id: string) => void;
}

export const AdminEquipmentView: React.FC<AdminEquipmentViewProps> = ({ equipmentList, onAddEquipment, onUpdateEquipment, onToggleAvailability, onDeleteEquipment }) => {
  const { t } = useLanguage();
  // Local Form State
  const [editingId, setEditingId] = useState<string | null>(null);
  
  const [newEqName, setNewEqName] = useState('');
  const [newEqType, setNewEqType] = useState<EquipmentType>(EquipmentType.HEAVY);
  const [newEqPrice, setNewEqPrice] = useState('');
  const [newEqDesc, setNewEqDesc] = useState('');
  const [newEqImage, setNewEqImage] = useState<string | null>(null);
  const [newEqCity, setNewEqCity] = useState('');

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        setNewEqImage(reader.result as string);
      };
      reader.readAsDataURL(file);
    }
  };

  const handleEditClick = (eq: Equipment) => {
    setEditingId(eq.id);
    setNewEqName(eq.name);
    setNewEqType(eq.type);
    setNewEqPrice(eq.pricePerHour.toString());
    setNewEqDesc(eq.description);
    setNewEqImage(eq.imageUrl);
    setNewEqCity(eq.city || '');
    // Scroll to top to see form
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleCancelEdit = () => {
    setEditingId(null);
    setNewEqName('');
    setNewEqPrice('');
    setNewEqDesc('');
    setNewEqImage(null);
    setNewEqCity('');
  };

  const handleSubmit = () => {
    if (!newEqName || !newEqPrice) return;
    
    // Use existing image if not changed (when editing) or generate random if new
    const imageUrl = newEqImage || `https://picsum.photos/400/300?random=${Date.now()}`;

    if (editingId) {
      // Find original to preserve other fields (like availability)
      const original = equipmentList.find(e => e.id === editingId);
      if (original) {
        onUpdateEquipment({
          ...original,
          name: newEqName,
          type: newEqType,
          pricePerHour: Number(newEqPrice),
          description: newEqDesc || '',
          imageUrl: imageUrl,
          city: newEqCity
        });
      }
    } else {
      onAddEquipment({
        name: newEqName,
        type: newEqType,
        pricePerHour: Number(newEqPrice),
        description: newEqDesc || 'Новое оборудование',
        imageUrl: imageUrl,
        isAvailable: true,
        city: newEqCity
      });
    }

    // Reset form
    handleCancelEdit();
  };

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
    <div key={eq.id} className={`group flex gap-4 items-center bg-white dark:bg-gray-800 p-3 rounded-2xl border relative overflow-hidden transition-all hover:bg-gray-50 dark:hover:bg-gray-750 ${editingId === eq.id ? 'border-brand-yellow ring-1 ring-brand-yellow' : 'border-gray-200 dark:border-gray-700 shadow-sm dark:shadow-none'}`}>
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
                onClick={(e) => { e.stopPropagation(); handleEditClick(eq); }}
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
    <div className="pb-28 pt-6 px-4">
      <h2 className="text-3xl font-black text-gray-900 dark:text-white mb-6">{t('admin_equipment.title')}</h2>
      
      {/* Form */}
      <div className={`bg-white dark:bg-gray-800 p-5 rounded-3xl shadow-lg border mb-8 transition-colors ${editingId ? 'border-brand-yellow shadow-brand-yellow/10' : 'border-gray-200 dark:border-gray-700'}`}>
        <div className="flex justify-between items-center mb-4">
          <h3 className="font-bold text-gray-900 dark:text-gray-100 flex items-center gap-2">
            <span className="bg-brand-yellow/20 p-1.5 rounded-lg text-brand-yellow">{editingId ? '✏️' : '➕'}</span>
            {editingId ? t('admin_equipment.edit_title') : t('admin_equipment.add_title')}
          </h3>
          {editingId && (
            <button 
              onClick={handleCancelEdit} 
              className="text-xs font-bold text-gray-500 hover:text-gray-900 dark:hover:text-white uppercase tracking-wider bg-gray-100 dark:bg-gray-700 px-3 py-1 rounded-lg transition-colors"
            >
              {t('common.cancel')}
            </button>
          )}
        </div>
        
        <div className="space-y-4">
          
          {/* Image Upload */}
          <div className="flex items-center gap-4 bg-gray-50 dark:bg-gray-900 p-3 rounded-2xl border border-gray-200 dark:border-gray-700 border-dashed">
            <div className={`w-20 h-20 rounded-xl flex items-center justify-center overflow-hidden bg-gray-200 dark:bg-gray-800 relative`}>
              {newEqImage ? (
                <img src={newEqImage} alt="Preview" className="w-full h-full object-cover" />
              ) : (
                <span className="text-2xl opacity-30">📷</span>
              )}
            </div>
            <div className="flex-1">
               <label className="block w-full">
                 <input type="file" accept="image/*" className="hidden" onChange={handleImageUpload} />
                 <Tooltip content={t('admin_equipment.image_upload')}>
                    <div className="w-full py-2 px-4 rounded-xl border border-gray-300 dark:border-gray-600 text-gray-600 dark:text-gray-300 text-sm font-bold text-center cursor-pointer hover:bg-gray-200 dark:hover:bg-gray-800 hover:text-gray-900 dark:hover:text-white transition-colors">
                    {newEqImage ? t('admin_equipment.image_change') : t('admin_equipment.image_upload')}
                    </div>
                 </Tooltip>
               </label>
               <p className="text-[10px] text-gray-400 dark:text-gray-500 mt-2 text-center">{t('admin_equipment.supported_formats')}</p>
            </div>
          </div>

          <input 
            type="text" 
            placeholder={t('admin_equipment.name_placeholder')}
            className="w-full bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-700 rounded-xl p-3 outline-none focus:border-brand-yellow text-gray-900 dark:text-white transition-colors text-sm placeholder-gray-400 dark:placeholder-gray-500 shadow-sm"
            value={newEqName}
            onChange={(e) => setNewEqName(e.target.value)}
          />
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <select 
              className="w-full bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-700 rounded-xl p-3 outline-none text-sm appearance-none text-gray-900 dark:text-white shadow-sm"
              value={newEqType}
              onChange={(e) => setNewEqType(e.target.value as EquipmentType)}
            >
              <option value={EquipmentType.HEAVY}>{t('catalog.category_heavy')}</option>
              <option value={EquipmentType.LIGHT}>{t('catalog.category_light')}</option>
              <option value={EquipmentType.CARS}>{t('catalog.category_cars')}</option>
            </select>
            <input 
              type="number" 
              placeholder={t('admin_equipment.price_placeholder')}
              className="w-full bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-700 rounded-xl p-3 outline-none focus:border-brand-yellow text-gray-900 dark:text-white transition-colors text-sm placeholder-gray-400 dark:placeholder-gray-500 shadow-sm"
              value={newEqPrice}
              onChange={(e) => setNewEqPrice(e.target.value)}
            />
          </div>
          <input 
            type="text" 
            placeholder={t('admin_equipment.city_placeholder')}
            className="w-full bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-700 rounded-xl p-3 outline-none focus:border-brand-yellow text-gray-900 dark:text-white transition-colors text-sm placeholder-gray-400 dark:placeholder-gray-500 shadow-sm"
            value={newEqCity}
            onChange={(e) => setNewEqCity(e.target.value)}
          />
          <textarea 
            placeholder={t('admin_equipment.desc_placeholder')}
            className="w-full bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-700 rounded-xl p-3 outline-none focus:border-brand-yellow text-gray-900 dark:text-white transition-colors h-20 resize-none text-sm placeholder-gray-400 dark:placeholder-gray-500 shadow-sm"
            value={newEqDesc}
            onChange={(e) => setNewEqDesc(e.target.value)}
          />
          <Button fullWidth onClick={handleSubmit} className="shadow-none" variant={editingId ? 'primary' : 'primary'}>
            {editingId ? t('admin_equipment.save_btn') : t('admin_equipment.add_btn')}
          </Button>
        </div>
      </div>

      {/* Sections */}
      <div>
        {/* ГПМ */}
        <div className="flex items-center gap-3 mb-4 mt-8">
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