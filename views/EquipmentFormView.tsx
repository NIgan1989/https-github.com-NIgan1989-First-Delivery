import React, { useState, useEffect } from 'react';
import { Button } from '../components/Button';
import { Equipment, EquipmentType } from '../types';
import { Tooltip } from '../components/Tooltip';
import { useLanguage } from '../context/LanguageContext';

interface EquipmentFormViewProps {
  initialData?: Equipment | null;
  onSubmit: (data: Omit<Equipment, 'id'> | Equipment) => void;
  onCancel: () => void;
}

export const EquipmentFormView: React.FC<EquipmentFormViewProps> = ({ initialData, onSubmit, onCancel }) => {
  const { t } = useLanguage();
  
  const [name, setName] = useState('');
  const [type, setType] = useState<EquipmentType>(EquipmentType.HEAVY);
  const [price, setPrice] = useState('');
  const [description, setDescription] = useState('');
  const [image, setImage] = useState<string | null>(null);
  const [city, setCity] = useState('');

  useEffect(() => {
    if (initialData) {
      setName(initialData.name);
      setType(initialData.type);
      setPrice(initialData.pricePerHour.toString());
      setDescription(initialData.description);
      setImage(initialData.imageUrl);
      setCity(initialData.city || '');
    } else {
      // Reset form for new entry
      setName('');
      setType(EquipmentType.HEAVY);
      setPrice('');
      setDescription('');
      setImage(null);
      setCity('');
    }
  }, [initialData]);

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        setImage(reader.result as string);
      };
      reader.readAsDataURL(file);
    }
  };

  const handleSubmit = () => {
    if (!name || !price) return;
    
    // Use existing image if not changed (when editing) or generate random if new
    const imageUrl = image || `https://picsum.photos/400/300?random=${Date.now()}`;

    const equipmentData = {
      name,
      type,
      pricePerHour: Number(price),
      description: description || 'Новое оборудование',
      imageUrl,
      isAvailable: initialData ? initialData.isAvailable : true,
      city
    };

    if (initialData) {
      onSubmit({ ...initialData, ...equipmentData });
    } else {
      onSubmit(equipmentData);
    }
  };

  return (
    <div className="pb-28 pt-6 px-4 max-w-3xl mx-auto">
      <div className="flex items-center gap-4 mb-6">
        <button 
          onClick={onCancel}
          className="w-10 h-10 rounded-xl bg-white dark:bg-gray-800 flex items-center justify-center text-gray-500 hover:text-gray-900 dark:hover:text-white shadow-sm border border-gray-200 dark:border-gray-700 transition-colors"
        >
          <svg xmlns="http://www.w3.org/2000/svg" className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15 19l-7-7 7-7" />
          </svg>
        </button>
        <h2 className="text-3xl font-black text-gray-900 dark:text-white">
          {initialData ? t('admin_equipment.edit_title') : t('admin_equipment.add_title')}
        </h2>
      </div>
      
      <div className="bg-white dark:bg-gray-800 p-5 rounded-3xl shadow-lg border border-gray-200 dark:border-gray-700">
        <div className="space-y-4">
          
          {/* Image Upload */}
          <div className="flex items-center gap-4 bg-gray-50 dark:bg-gray-900 p-3 rounded-2xl border border-gray-200 dark:border-gray-700 border-dashed">
            <div className={`w-20 h-20 rounded-xl flex items-center justify-center overflow-hidden bg-gray-200 dark:bg-gray-800 relative`}>
              {image ? (
                <img src={image} alt="Preview" className="w-full h-full object-cover" />
              ) : (
                <span className="text-2xl opacity-30">📷</span>
              )}
            </div>
            <div className="flex-1">
               <label className="block w-full">
                 <input type="file" accept="image/*" className="hidden" onChange={handleImageUpload} />
                 <Tooltip content={t('admin_equipment.image_upload')}>
                    <div className="w-full py-2 px-4 rounded-xl border border-gray-300 dark:border-gray-600 text-gray-600 dark:text-gray-300 text-sm font-bold text-center cursor-pointer hover:bg-gray-200 dark:hover:bg-gray-800 hover:text-gray-900 dark:hover:text-white transition-colors">
                    {image ? t('admin_equipment.image_change') : t('admin_equipment.image_upload')}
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
            value={name}
            onChange={(e) => setName(e.target.value)}
          />
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <select 
              className="w-full bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-700 rounded-xl p-3 outline-none text-sm appearance-none text-gray-900 dark:text-white shadow-sm"
              value={type}
              onChange={(e) => setType(e.target.value as EquipmentType)}
            >
              <option value={EquipmentType.HEAVY}>{t('catalog.category_heavy')}</option>
              <option value={EquipmentType.LIGHT}>{t('catalog.category_light')}</option>
              <option value={EquipmentType.CARS}>{t('catalog.category_cars')}</option>
            </select>
            <input 
              type="number" 
              placeholder={t('admin_equipment.price_placeholder')}
              className="w-full bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-700 rounded-xl p-3 outline-none focus:border-brand-yellow text-gray-900 dark:text-white transition-colors text-sm placeholder-gray-400 dark:placeholder-gray-500 shadow-sm"
              value={price}
              onChange={(e) => setPrice(e.target.value)}
            />
          </div>
          <input 
            type="text" 
            placeholder={t('admin_equipment.city_placeholder')}
            className="w-full bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-700 rounded-xl p-3 outline-none focus:border-brand-yellow text-gray-900 dark:text-white transition-colors text-sm placeholder-gray-400 dark:placeholder-gray-500 shadow-sm"
            value={city}
            onChange={(e) => setCity(e.target.value)}
          />
          <textarea 
            placeholder={t('admin_equipment.desc_placeholder')}
            className="w-full bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-700 rounded-xl p-3 outline-none focus:border-brand-yellow text-gray-900 dark:text-white transition-colors h-20 resize-none text-sm placeholder-gray-400 dark:placeholder-gray-500 shadow-sm"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
          />
          <Button fullWidth onClick={handleSubmit} className="shadow-none" variant="primary">
            {initialData ? t('admin_equipment.save_btn') : t('admin_equipment.add_btn')}
          </Button>
        </div>
      </div>
    </div>
  );
};
