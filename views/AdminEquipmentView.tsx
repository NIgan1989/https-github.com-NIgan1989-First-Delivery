import React from 'react';
import { Equipment, EquipmentType } from '../types';
import { Tooltip } from '../components/Tooltip';
import { useLanguage } from '../context/LanguageContext';
import { Icons } from '../components/Icons';
import { Button } from '../components/Button';
import { ensureUploaded, isInlinePhoto } from '../lib/photos';

interface AdminEquipmentViewProps {
  equipmentList: Equipment[];
  onAddClick: () => void;
  onEditClick: (eq: Equipment) => void;
  onToggleAvailability: (id: string, currentStatus: boolean) => void;
  onDeleteEquipment: (id: string) => void;
  onOpen?: (eq: Equipment) => void;
  /** Saves without a toast; used by the photo optimiser */
  onSilentUpdate?: (eq: Equipment) => Promise<void>;
}

export const AdminEquipmentView: React.FC<AdminEquipmentViewProps> = ({ 
  equipmentList, 
  onAddClick, 
  onEditClick, 
  onToggleAvailability, 
  onDeleteEquipment,
  onOpen,
  onSilentUpdate
}) => {
  const { t } = useLanguage();
  const [migrating, setMigrating] = React.useState<{ done: number; total: number } | null>(null);
  const [migrateError, setMigrateError] = React.useState<string | null>(null);
  const inline = equipmentList.filter(e => isInlinePhoto(e.imageUrl) || (e.images || []).some(isInlinePhoto));

  // Move photos stored as text in the database into Storage: the catalog loads much faster on phones
  const migratePhotos = async () => {
    if (!onSilentUpdate) return;
    setMigrateError(null);
    setMigrating({ done: 0, total: inline.length });
    let done = 0;
    for (const eq of inline) {
      try {
        const images = await ensureUploaded(eq.images && eq.images.length ? eq.images : [eq.imageUrl]);
        await onSilentUpdate({ ...eq, images, imageUrl: images[0] });
      } catch (err) {
        console.error(err);
        setMigrateError(`Не удалось перенести фото «${eq.name}». Попробуйте ещё раз.`);
        break;
      }
      done += 1;
      setMigrating({ done, total: inline.length });
    }
    setMigrating(null);
  };

  // Filter lists
  const heavyEquipment = equipmentList.filter(eq => eq.type === EquipmentType.HEAVY);
  const lightEquipment = equipmentList.filter(eq => eq.type === EquipmentType.LIGHT);
  const carsEquipment = equipmentList.filter(eq => eq.type === EquipmentType.CARS);
  const partnerEquipment = equipmentList.filter(eq => eq.type === EquipmentType.PARTNER);

  const contractExpired = (eq: Equipment) => !!eq.partnerContractUntil && new Date(eq.partnerContractUntil + 'T23:59:59') < new Date();

  const getTypeName = (type: EquipmentType) => {
      switch(type) {
          case EquipmentType.HEAVY: return t('catalog.category_heavy');
          case EquipmentType.LIGHT: return t('catalog.category_light');
          case EquipmentType.CARS: return t('catalog.category_cars');
          case EquipmentType.PARTNER: return t('catalog.category_partner');
          default: return '';
      }
  };

  const renderEquipmentCard = (eq: Equipment) => (
    <div key={eq.id} className="card flex flex-col sm:flex-row sm:items-center gap-3 sm:gap-4 p-3 sm:pr-4 transition-colors hover:border-gray-300 dark:hover:border-white/[0.14]">
     <div className={`flex items-center gap-3 sm:gap-4 flex-1 min-w-0 ${onOpen ? 'cursor-pointer' : ''}`} onClick={onOpen ? () => onOpen(eq) : undefined} role={onOpen ? 'button' : undefined} tabIndex={onOpen ? 0 : undefined} onKeyDown={onOpen ? (e) => { if (e.key === 'Enter') onOpen(eq); } : undefined}>
      <div className="relative shrink-0">
        <img
          src={eq.imageUrl}
          alt=""
          loading="lazy"
          className={`w-20 h-16 sm:w-24 sm:h-[72px] rounded-xl object-cover bg-gray-100 dark:bg-white/[0.08] ${!eq.isAvailable ? 'grayscale opacity-60' : ''}`}
        />
      </div>

      <div className="flex-1 min-w-0">
        <p className="font-semibold text-gray-900 dark:text-gray-100 m-0 line-clamp-2 sm:line-clamp-1 leading-snug">{eq.name}</p>
        <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-gray-500 dark:text-gray-400">
          <span className="tabular font-medium text-gray-700 dark:text-gray-300">{eq.pricePerHour.toLocaleString('ru-RU')} ₸ <span className="font-normal text-gray-500">{t('catalog.per_hour_label')}</span></span>
          {eq.city && <span className="inline-flex items-center gap-1"><Icons.Pin size={12} />{eq.city}</span>}
          {eq.type === EquipmentType.PARTNER && (eq.partnerName || eq.partnerContract) && (
            <span className="truncate">{[eq.partnerName, eq.partnerContract && `дог. № ${eq.partnerContract}`].filter(Boolean).join(' · ')}</span>
          )}
          {eq.type === EquipmentType.PARTNER && contractExpired(eq) && <span className="badge badge-error">Договор истёк</span>}
          <span className={`badge ${eq.isAvailable ? 'badge-success' : 'badge-error'}`}>
            {eq.isAvailable ? t('catalog.available') : t('catalog.busy')}
          </span>
        </div>
      </div>

     </div>

      <div className="flex items-center justify-between sm:justify-end gap-1 sm:gap-2 shrink-0 border-t sm:border-0 border-gray-100 dark:border-white/[0.07] pt-2 sm:pt-0">
        <Tooltip content={eq.isAvailable ? t('admin_equipment.make_unavailable') : t('admin_equipment.make_available')} position="left">
          <button
            type="button"
            role="switch"
            aria-checked={eq.isAvailable}
            aria-label={eq.isAvailable ? t('admin_equipment.make_unavailable') : t('admin_equipment.make_available')}
            onClick={(e) => { e.stopPropagation(); onToggleAvailability(eq.id, eq.isAvailable); }}
            className={`w-11 h-6 rounded-full transition-colors relative mr-1 ${eq.isAvailable ? 'bg-success dark:bg-emerald-500/80' : 'bg-gray-300 dark:bg-white/[0.12]'}`}
          >
            <span className={`w-5 h-5 bg-white rounded-full shadow absolute top-0.5 transition-all duration-200 ${eq.isAvailable ? 'left-[22px]' : 'left-0.5'}`} />
          </button>
        </Tooltip>
        <div className="flex items-center gap-1">
        <Tooltip content={t('admin_equipment.edit')}>
          <button
            type="button"
            aria-label={t('admin_equipment.edit')}
            onClick={(e) => { e.stopPropagation(); onEditClick(eq); }}
            className="w-9 h-9 rounded-xl flex items-center justify-center text-gray-500 hover:text-gray-900 hover:bg-gray-100 dark:text-gray-400 dark:hover:text-white dark:hover:bg-white/[0.05] transition-colors"
          >
            <Icons.Edit size={16} />
          </button>
        </Tooltip>
        <Tooltip content={t('admin_equipment.delete')}>
          <button
            type="button"
            aria-label={t('admin_equipment.delete')}
            onClick={(e) => { e.stopPropagation(); onDeleteEquipment(eq.id); }}
            className="w-9 h-9 rounded-xl flex items-center justify-center text-gray-400 hover:text-error hover:bg-error/10 transition-colors"
          >
            <Icons.Trash size={16} />
          </button>
        </Tooltip>
        </div>
      </div>
    </div>
  );

  const sections = [
    { key: 'heavy', title: t('catalog.category_heavy'), items: heavyEquipment, dot: 'bg-orange-500' },
    { key: 'light', title: t('catalog.category_light'), items: lightEquipment, dot: 'bg-sky-500' },
    { key: 'cars', title: t('catalog.category_cars'), items: carsEquipment, dot: 'bg-emerald-500' },
    { key: 'partner', title: t('catalog.category_partner'), items: partnerEquipment, dot: 'bg-violet-500' },
  ];
  const availableCount = equipmentList.filter(e => e.isAvailable).length;

  return (
    <div className="relative pb-20 sm:pb-0">
      <header className="page-header">
        <div>
          <h1 className="page-title">{t('admin_equipment.title')}</h1>
          <p className="page-subtitle">
            Всего <span className="tabular font-medium text-gray-900 dark:text-gray-100">{equipmentList.length}</span> · доступно <span className="tabular font-medium text-gray-900 dark:text-gray-100">{availableCount}</span>
          </p>
        </div>
        <Button onClick={onAddClick} leftIcon={<Icons.Plus size={18} />} className="hidden sm:inline-flex">
          {t('admin_equipment.add_title')}
        </Button>
      </header>

      {onSilentUpdate && (inline.length > 0 || migrating) && (
        <div className="card p-4 mb-5 flex flex-col sm:flex-row sm:items-center gap-3 border-warning/30 dark:border-warning/30">
          <span className="w-10 h-10 rounded-xl bg-warning/10 text-warning flex items-center justify-center shrink-0"><Icons.Alert size={18} /></span>
          <div className="flex-1 min-w-0">
            <div className="text-sm font-semibold text-gray-900 dark:text-gray-100">Фото замедляют каталог</div>
            <div className="text-xs text-gray-500 dark:text-gray-400">
              {migrating
                ? `Переношу фото: ${migrating.done} из ${migrating.total}…`
                : migrateError || `У ${inline.length} ед. техники фото хранятся прямо в базе. Перенесите их в хранилище: каталог будет грузиться в разы быстрее.`}
            </div>
          </div>
          <Button size="sm" variant="primary" className="h-10 shrink-0" isLoading={!!migrating} disabled={!!migrating} onClick={migratePhotos}>Перенести фото</Button>
        </div>
      )}

      {/* Mobile floating action button (above tab bar) */}
      <button
        onClick={onAddClick}
        aria-label={t('admin_equipment.add_title')}
        className="sm:hidden fixed right-4 bottom-[calc(4.75rem+env(safe-area-inset-bottom))] w-14 h-14 bg-brand-500 text-white rounded-2xl shadow-raised flex items-center justify-center active:scale-95 transition-transform z-40"
      >
        <Icons.Plus size={26} strokeWidth={2.2} />
      </button>

      <div className="space-y-8">
        {sections.map(sec => (
          <section key={sec.key} aria-labelledby={`sec-${sec.key}`}>
            <div className="flex items-center gap-2 mb-3">
              <span className={`w-2 h-2 rounded-full ${sec.dot}`} />
              <h2 id={`sec-${sec.key}`} className="text-base font-semibold m-0">{sec.title}</h2>
              <span className="text-sm text-gray-400 tabular">{sec.items.length}</span>
            </div>
            {sec.items.length > 0 ? (
              <div className="grid grid-cols-1 xl:grid-cols-2 gap-3">
                {sec.items.map(renderEquipmentCard)}
              </div>
            ) : (
              <p className="text-sm text-gray-500 py-6 px-4 text-center card border-dashed shadow-none m-0">{sec.key === 'partner' ? 'Здесь будет техника, взятая в субаренду у партнёров по договору. Нажмите «Добавить технику» и выберите категорию «Техника партнёров».' : t('admin_equipment.list_empty')}</p>
            )}
          </section>
        ))}
      </div>
    </div>
  );
};
