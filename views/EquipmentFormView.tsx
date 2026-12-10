import React, { useState, useEffect } from 'react';
import { Button } from '../components/Button';
import { Equipment, EquipmentType } from '../types';
import { Tooltip } from '../components/Tooltip';
import { useLanguage } from '../context/LanguageContext';
import { Icons } from '../components/Icons';
import { ensureUploaded } from '../lib/photos';

const MAX_PHOTOS = 10;

interface EquipmentFormViewProps {
  initialData?: Equipment | null;
  onSubmit: (data: Omit<Equipment, 'id'> | Equipment) => void | Promise<void>;
  onCancel: () => void;
}

export const EquipmentFormView: React.FC<EquipmentFormViewProps> = ({ initialData, onSubmit, onCancel }) => {
  const { t } = useLanguage();
  
  const [name, setName] = useState('');
  const [type, setType] = useState<EquipmentType>(EquipmentType.HEAVY);
  const [price, setPrice] = useState('');
  const [description, setDescription] = useState('');
  // Photos: public URLs or freshly picked files as data URLs (uploaded on save). First = cover.
  const [photos, setPhotos] = useState<string[]>([]);
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [city, setCity] = useState('');
  const [partnerName, setPartnerName] = useState('');
  const [partnerContract, setPartnerContract] = useState('');
  const [partnerContractUntil, setPartnerContractUntil] = useState('');

  useEffect(() => {
    if (initialData) {
      setName(initialData.name);
      setType(initialData.type);
      setPrice(initialData.pricePerHour.toString());
      setDescription(initialData.description);
      setPhotos(initialData.images && initialData.images.length ? initialData.images : (initialData.imageUrl ? [initialData.imageUrl] : []));
      setCity(initialData.city || '');
      setPartnerName(initialData.partnerName || '');
      setPartnerContract(initialData.partnerContract || '');
      setPartnerContractUntil(initialData.partnerContractUntil || '');
    } else {
      // Reset form for new entry
      setName('');
      setType(EquipmentType.HEAVY);
      setPrice('');
      setDescription('');
      setPhotos([]);
      setCity('');
      setPartnerName('');
      setPartnerContract('');
      setPartnerContractUntil('');
    }
  }, [initialData]);

  const isPartner = type === EquipmentType.PARTNER;

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []).slice(0, MAX_PHOTOS - photos.length);
    files.forEach(file => {
      const reader = new FileReader();
      reader.onloadend = () => setPhotos(prev => prev.length < MAX_PHOTOS ? [...prev, reader.result as string] : prev);
      reader.readAsDataURL(file);
    });
    e.target.value = '';
  };
  const removePhoto = (i: number) => setPhotos(prev => prev.filter((_, j) => j !== i));
  const makeCover = (i: number) => setPhotos(prev => [prev[i], ...prev.filter((_, j) => j !== i)]);

  const handleSubmit = async () => {
    if (!name || !price || saving) return;
    if (isPartner && !partnerName.trim()) return;
    setSaving(true); setSaveError(null);
    let images: string[];
    try {
      images = await ensureUploaded(photos);
    } catch (err) {
      console.error(err);
      setSaveError('Не удалось загрузить фото. Проверьте интернет и попробуйте ещё раз.');
      setSaving(false);
      return;
    }
    const imageUrl = images[0] || '';

    const equipmentData = {
      name,
      type,
      pricePerHour: Number(price),
      description: description || 'Новое оборудование',
      imageUrl,
      images,
      isAvailable: initialData ? initialData.isAvailable : true,
      city,
      partnerName: isPartner ? partnerName.trim() : undefined,
      partnerContract: isPartner ? (partnerContract.trim() || undefined) : undefined,
      partnerContractUntil: isPartner ? (partnerContractUntil || undefined) : undefined
    };

    try {
      if (initialData) await onSubmit({ ...initialData, ...equipmentData });
      else await onSubmit(equipmentData);
    } finally {
      setSaving(false);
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
        {/* Photos */}
        <div>
          <div className="flex items-baseline justify-between mb-2">
            <span className="label mb-0">Фотографии</span>
            <span className="text-xs text-gray-500 tabular">{photos.length} / {MAX_PHOTOS}</span>
          </div>
          <div className="grid grid-cols-3 sm:grid-cols-4 gap-2.5">
            {photos.map((src, i) => (
              <div key={src.slice(-40) + i} className="relative aspect-[4/3] rounded-xl overflow-hidden bg-gray-100 dark:bg-surface-muted group">
                <img src={src} alt={`Фото ${i + 1}`} className="w-full h-full object-cover text-transparent" />
                {i === 0 && <span className="absolute left-1.5 bottom-1.5 badge bg-brand-500 text-white border-transparent">Обложка</span>}
                <div className="absolute top-1.5 right-1.5 flex gap-1">
                  {i > 0 && (
                    <button type="button" onClick={() => makeCover(i)} title="Сделать обложкой" aria-label={`Сделать фото ${i + 1} обложкой`}
                      className="w-7 h-7 rounded-full bg-black/55 text-white flex items-center justify-center backdrop-blur-sm"><Icons.Sparkles size={14} /></button>
                  )}
                  <button type="button" onClick={() => removePhoto(i)} title="Удалить" aria-label={`Удалить фото ${i + 1}`}
                    className="w-7 h-7 rounded-full bg-black/55 text-white flex items-center justify-center backdrop-blur-sm"><Icons.X size={14} /></button>
                </div>
              </div>
            ))}
            {photos.length < MAX_PHOTOS && (
              <label className="aspect-[4/3] rounded-xl border-2 border-dashed border-gray-300 dark:border-white/[0.12] flex flex-col items-center justify-center gap-1 text-gray-500 cursor-pointer hover:border-brand-500 hover:text-accent transition-colors">
                <input type="file" accept="image/jpeg,image/png,image/webp" multiple className="sr-only" onChange={handleImageUpload} />
                <Icons.Plus size={22} />
                <span className="text-xs font-medium">{photos.length ? 'Ещё фото' : t('admin_equipment.image_upload')}</span>
              </label>
            )}
          </div>
          <p className="text-xs text-gray-500 mt-2 mb-0">Первое фото будет обложкой. Фото сжимаются автоматически перед загрузкой.</p>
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
                <option value={EquipmentType.PARTNER}>{t('catalog.category_partner')}</option>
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

        {isPartner && (
          <fieldset className="rounded-2xl border border-violet-200 dark:border-violet-500/25 bg-violet-50/60 dark:bg-violet-500/[0.06] p-4 space-y-4">
            <legend className="px-1.5 text-sm font-semibold text-violet-700 dark:text-violet-300">Субаренда у партнёра</legend>
            <div>
              <label htmlFor="eq-partner" className="label">Партнёр (владелец техники)</label>
              <input id="eq-partner" type="text" required placeholder="ТОО «СпецТехСервис»" className="field" value={partnerName} onChange={(e) => setPartnerName(e.target.value)} />
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label htmlFor="eq-contract" className="label">№ договора субаренды</label>
                <input id="eq-contract" type="text" placeholder="СА-12/2026" className="field" value={partnerContract} onChange={(e) => setPartnerContract(e.target.value)} />
              </div>
              <div>
                <label htmlFor="eq-contract-until" className="label">Договор действует до</label>
                <input id="eq-contract-until" type="date" className="field" value={partnerContractUntil} onChange={(e) => setPartnerContractUntil(e.target.value)} />
              </div>
            </div>
            <p className="text-xs text-gray-500 m-0">Партнёров видят все пользователи, номер и срок договора видят только администраторы.</p>
          </fieldset>
        )}

        <div>
          <label htmlFor="eq-city" className="label">{t('catalog.filter_city')}</label>
          <input id="eq-city" type="text" list="eq-city-list" placeholder="Павлодар" className="field" value={city} onChange={(e) => setCity(e.target.value)} />
          <datalist id="eq-city-list"><option value="Павлодар" /><option value="Атырау" /></datalist>
        </div>

        <div>
          <label htmlFor="eq-desc" className="label">{t('admin_equipment.desc_placeholder').replace('...', '')}</label>
          <textarea id="eq-desc" rows={4} placeholder="Гос. номер, год выпуска, грузоподъёмность…" className="field h-auto py-3 resize-y" value={description} onChange={(e) => setDescription(e.target.value)} />
        </div>

        {saveError && (
          <div role="alert" className="flex items-start gap-2 text-sm text-error-dark dark:text-red-300 bg-error/10 border border-error/20 p-3 rounded-xl">
            <Icons.Alert size={16} className="mt-0.5 shrink-0" />{saveError}
          </div>
        )}
        <div className="flex flex-col-reverse sm:flex-row gap-3 pt-1">
          <Button type="button" variant="secondary" onClick={onCancel} className="sm:flex-1">{t('common.cancel')}</Button>
          <Button type="submit" variant="primary" className="sm:flex-[2]" isLoading={saving} disabled={saving}>
            {initialData ? t('admin_equipment.save_btn') : t('admin_equipment.add_btn')}
          </Button>
        </div>
      </form>
    </div>
  );
};
