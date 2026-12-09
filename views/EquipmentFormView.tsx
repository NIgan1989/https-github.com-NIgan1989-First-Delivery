import React, { useState, useEffect } from 'react';
import { Button } from '../components/Button';
import { Equipment, EquipmentType } from '../types';
import { Tooltip } from '../components/Tooltip';
import { useLanguage } from '../context/LanguageContext';
import { Icons } from '../components/Icons';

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
    <div className="max-w-2xl">
      <div className="mb-6">
        <button
          onClick={onCancel}
          className="inline-flex items-center gap-1 -ml-2 h-9 px-2 rounded-lg text-sm font-medium text-gray-500 hover:text-gray-900 dark:hover:text-white hover:bg-gray-100 dark:hover:bg-white/[0.05] transition-colors mb-2"
        >
          <Icons.ChevronLeft size={18} /> {t('admin_equipment.title')}
        </button>
        <h1 className="page-title">
          {initialData ? t('admin_equipment.edit_title') : t('admin_equipment.add_title')}
        </h1>
      </div>

      <form className="card p-5 sm:p-6 space-y-5" onSubmit={(e) => { e.preventDefault(); handleSubmit(); }}>
        {/* Photo */}
        <div className="flex items-center gap-4">
          <div className="w-24 h-[72px] rounded-xl flex items-center justify-center overflow-hidden bg-gray-100 dark:bg-surface-muted border border-dashed border-gray-300 dark:border-white/[0.07] text-gray-400 shrink-0">
            {image ? <img src={image} alt="" className="w-full h-full object-cover" /> : <Icons.Truck size={28} />}
          </div>
          <div className="min-w-0">
            <label className="inline-flex">
              <input type="file" accept="image/*" className="sr-only" onChange={handleImageUpload} />
              <span className="inline-flex items-center h-9 px-3.5 rounded-xl border border-gray-200 dark:border-white/[0.07] bg-white dark:bg-surface text-sm font-medium text-gray-700 dark:text-gray-200 cursor-pointer hover:bg-gray-50 dark:hover:bg-white/[0.05] transition-colors">
                {image ? t('admin_equipment.image_change') : t('admin_equipment.image_upload')}
              </span>
            </label>
            <p className="text-xs text-gray-500 mt-1.5 mb-0">{t('admin_equipment.supported_formats')}</p>
          </div>
        </div>

        <div>
          <label htmlFor="eq-name" className="label">{t('admin_equipment.name_placeholder').split(' (')[0]}</label>
          <input id="eq-name" type="text" required placeholder={t('admin_equipment.name_placeholder')} className="field" value={name} onChange={(e) => setName(e.target.value)} />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label htmlFor="eq-type" className="label">Категория</label>
            <div className="relative">
              <select id="eq-type" className="field appearance-none pr-9 cursor-pointer" value={type} onChange={(e) => setType(e.target.value as EquipmentType)}>
                <option value={EquipmentType.HEAVY}>{t('catalog.category_heavy')}</option>
                <option value={EquipmentType.LIGHT}>{t('catalog.category_light')}</option>
                <option value={EquipmentType.CARS}>{t('catalog.category_cars')}</option>
              </select>
              <Icons.ChevronDown size={16} className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 pointer-events-none" />
            </div>
          </div>
          <div>
            <label htmlFor="eq-price" className="label">{t('admin_equipment.price_placeholder')}</label>
            <div className="relative">
              <input id="eq-price" type="number" inputMode="numeric" min={0} required placeholder="15000" className="field pr-10 tabular" value={price} onChange={(e) => setPrice(e.target.value)} />
              <span className="absolute right-3.5 top-1/2 -translate-y-1/2 text-sm text-gray-400 pointer-events-none">₸</span>
            </div>
          </div>
        </div>

        <div>
          <label htmlFor="eq-city" className="label">{t('catalog.filter_city')}</label>
          <input id="eq-city" type="text" list="eq-city-list" placeholder="Павлодар" className="field" value={city} onChange={(e) => setCity(e.target.value)} />
          <datalist id="eq-city-list"><option value="Павлодар" /><option value="Атырау" /></datalist>
        </div>

        <div>
          <label htmlFor="eq-desc" className="label">{t('admin_equipment.desc_placeholder').replace('...', '')}</label>
          <textarea id="eq-desc" rows={4} placeholder="Гос. номер, год выпуска, грузоподъёмность…" className="field h-auto py-3 resize-y" value={description} onChange={(e) => setDescription(e.target.value)} />
        </div>

        <div className="flex flex-col-reverse sm:flex-row gap-3 pt-1">
          <Button type="button" variant="secondary" onClick={onCancel} className="sm:flex-1">{t('common.cancel')}</Button>
          <Button type="submit" variant="primary" className="sm:flex-[2]">
            {initialData ? t('admin_equipment.save_btn') : t('admin_equipment.add_btn')}
          </Button>
        </div>
      </form>
    </div>
  );
};
