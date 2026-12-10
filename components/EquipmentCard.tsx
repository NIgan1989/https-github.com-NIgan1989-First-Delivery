import React, { useState } from 'react';
import { Equipment, EquipmentType, UserRole } from '../types';
import { generateEquipmentAdvice } from '../services/geminiService';
import { useLanguage } from '../context/LanguageContext';
import { Icons } from './Icons';
import { useFavorites } from '../lib/rental';
import { haptic } from '../lib/mobile';

interface EquipmentCardProps {
  equipment: Equipment;
  onRent?: (equipment: Equipment) => void;
  onUpdateAI?: (id: string, text: string) => void;
  userRole: UserRole;
  onDelete?: (id: string) => void;
  viewMode?: 'GRID' | 'LIST';
  /** Opens the detail sheet; falls back to onRent */
  onOpen?: (equipment: Equipment) => void;
}

export const EquipmentCard: React.FC<EquipmentCardProps> = ({ 
  equipment, 
  onRent, 
  userRole, 
  onUpdateAI, 
  onDelete,
  viewMode = 'GRID',
  onOpen
}) => {
  const { isFav, toggle } = useFavorites();
  const fav = isFav(equipment.id);
  const { t, language } = useLanguage();
  const [loadingAi, setLoadingAi] = useState(false);
  const [tempAiSummary, setTempAiSummary] = useState<string | null>(null);
  const [showFullAi, setShowFullAi] = useState(false);
  const [isDescriptionExpanded, setIsDescriptionExpanded] = useState(false);

  // Localized Content
  const displayName = language === 'kz' ? (equipment.name_kz || equipment.name) : language === 'en' ? (equipment.name_en || equipment.name) : equipment.name;
  const displayDescription = language === 'kz' ? (equipment.description_kz || equipment.description) : language === 'en' ? (equipment.description_en || equipment.description) : equipment.description;

  const currentAiSummary = equipment.aiSummary || tempAiSummary;

  const handleAskAI = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (loadingAi) return;
    setLoadingAi(true);
    generateEquipmentAdvice(equipment).then(advice => {
      if (onUpdateAI) onUpdateAI(equipment.id, advice);
      setTempAiSummary(advice);
      setLoadingAi(false);
    });
  };

  const toggleFullAi = (e: React.MouseEvent) => {
      e.stopPropagation();
      setShowFullAi(!showFullAi);
  };

  const getTypeLabel = (type: EquipmentType) => {
      switch (type) {
          case EquipmentType.HEAVY: return t('catalog.category_heavy');
          case EquipmentType.LIGHT: return t('catalog.category_light');
          case EquipmentType.CARS: return t('catalog.category_cars');
          case EquipmentType.PARTNER: return t('catalog.category_partner');
          default: return t('ui.equipment');
      }
  };

  const getTypeDot = (type: EquipmentType) => {
    switch (type) {
        case EquipmentType.HEAVY: return 'bg-orange-500';
        case EquipmentType.LIGHT: return 'bg-sky-500';
        case EquipmentType.CARS: return 'bg-emerald-500';
        case EquipmentType.PARTNER: return 'bg-violet-500';
        default: return 'bg-gray-400';
    }
  };

  const StatusBadge = () => equipment.isAvailable ? (
    <span className="badge bg-white/95 text-success-dark border-transparent shadow-soft dark:bg-black/60 dark:backdrop-blur-md dark:text-emerald-300">
      <span className="w-1.5 h-1.5 rounded-full bg-success" />{t('catalog.available')}
    </span>
  ) : (
    <span className="badge bg-white/95 text-error-dark border-transparent shadow-soft dark:bg-black/60 dark:backdrop-blur-md dark:text-rose-300">
      <span className="w-1.5 h-1.5 rounded-full bg-error" />{t('catalog.busy')}
    </span>
  );

  const TypeLabel = () => (
    <span className="inline-flex items-center gap-1.5 min-w-0 text-xs font-medium text-gray-500 dark:text-gray-400">
      <span className={`w-1.5 h-1.5 rounded-full shrink-0 ${getTypeDot(equipment.type)}`} />
      {equipment.type === EquipmentType.PARTNER && equipment.partnerName
        ? <span className="truncate min-w-0">{t('partner.label', { name: equipment.partnerName || '' })}</span>
        : getTypeLabel(equipment.type)}
    </span>
  );

  const Price = ({ large = false }: { large?: boolean }) => (
    <div className={`shrink-0 ${large ? 'text-left' : 'text-right'}`}>
      <div className={`font-bold text-gray-900 dark:text-gray-100 tabular leading-none ${large ? 'text-2xl' : 'text-lg'}`}>
        {equipment.pricePerHour.toLocaleString('ru-RU')} <span className="text-gray-400 font-semibold">₸</span>
      </div>
      <div className="text-xs text-gray-500 dark:text-gray-400 mt-1">{t('catalog.per_hour_label')}</div>
    </div>
  );

  const AiBlock = ({ compact = false }: { compact?: boolean }) => currentAiSummary ? (
    <div
      onClick={toggleFullAi}
      className={`rounded-2xl bg-violet-50 dark:bg-violet-500/10 border border-violet-100 dark:border-violet-500/20 cursor-pointer transition-colors hover:bg-violet-100/70 dark:hover:bg-violet-500/15 ${compact ? 'px-3 py-2' : 'p-3.5'}`}
    >
      <div className="flex items-center gap-1.5 text-xs font-semibold text-violet-700 dark:text-violet-300 mb-1">
        <Icons.Sparkles size={14} /> {t('catalog.ai_advice')}
      </div>
      <p className={`text-xs text-violet-900/80 dark:text-violet-200/80 leading-relaxed m-0 ${showFullAi ? '' : 'line-clamp-2'}`}>{currentAiSummary}</p>
    </div>
  ) : (
    <button
      onClick={handleAskAI}
      disabled={loadingAi}
      className={`inline-flex items-center gap-1.5 rounded-xl text-xs font-medium text-gray-500 dark:text-gray-400 hover:text-violet-700 dark:hover:text-violet-300 hover:bg-violet-50 dark:hover:bg-violet-500/10 transition-colors ${compact ? 'h-8 px-2 -ml-2' : 'h-9 px-3 -ml-3'}`}
    >
      <Icons.Sparkles size={14} className={loadingAi ? 'animate-spin' : ''} />
      {loadingAi ? t('common.loading') : t('catalog.ai_ask')}
    </button>
  );

  const handleCardClick = () => {
    if (onOpen) onOpen(equipment);
    else if (onRent) onRent(equipment);
  };

  const FavButton = ({ overlay = false }: { overlay?: boolean }) => (
    <button
      onClick={(e) => { e.stopPropagation(); haptic(); toggle(equipment.id); }}
      aria-pressed={fav}
      aria-label={fav ? t('x.remove_fav') : t('x.add_fav')}
      title={fav ? t('x.remove_fav') : t('x.add_fav')}
      className={overlay
        ? 'w-9 h-9 rounded-full bg-black/35 backdrop-blur-md text-white flex items-center justify-center transition-transform active:scale-90'
        : 'w-8 h-8 -mr-1 rounded-full flex items-center justify-center text-gray-400 hover:text-rose-500 transition-transform active:scale-90'}
    >
      <Icons.Heart size={overlay ? 18 : 17} className={fav ? 'fill-rose-500 text-rose-500' : ''} />
    </button>
  );

  const ReadMore = ({ limit }: { limit: number }) => displayDescription && displayDescription.length > limit ? (
    <button
      onClick={(e) => { e.stopPropagation(); setIsDescriptionExpanded(!isDescriptionExpanded); }}
      className="text-xs font-medium text-accent hover:underline"
    >
      {isDescriptionExpanded ? t('catalog.collapse') : t('catalog.read_more')}
    </button>
  ) : null;

  if (viewMode === 'LIST') {
    return (
      <article
        className="group card-interactive flex items-stretch gap-3 sm:gap-4 p-2.5 sm:p-4 cursor-pointer"
        onClick={handleCardClick}
      >
        <div className="relative self-start sm:self-auto w-24 sm:w-40 aspect-square sm:aspect-[4/3] rounded-xl sm:rounded-2xl overflow-hidden bg-gray-100 dark:bg-surface-muted shrink-0">
          <img src={equipment.imageUrl} alt={displayName} loading="lazy" decoding="async" className="w-full h-full object-cover text-transparent transition-transform duration-500 group-hover:scale-105" />
          {!equipment.isAvailable && <div className="absolute inset-0 bg-gray-950/40" />}
        </div>

        <div className="flex-1 min-w-0 flex flex-col">
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0 flex-1">
              <div className="flex items-center justify-between gap-3 mb-1"><TypeLabel /><span className="sm:hidden"><FavButton /></span></div>
              <h3 className="text-[15px] sm:text-lg font-semibold leading-snug m-0 line-clamp-2">{displayName}</h3>
            </div>
            <div className="hidden sm:flex items-start gap-2"><Price /><FavButton /></div>
          </div>
          <p className={`text-sm text-gray-500 dark:text-gray-400 mt-1 mb-0 ${isDescriptionExpanded ? '' : 'line-clamp-1'}`}>{displayDescription}</p>
          <div className="mt-auto pt-2 flex items-center justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <StatusBadge />
              <span className="hidden md:inline-flex items-center gap-1 text-xs text-gray-500"><Icons.Pin size={14} />{equipment.city || '—'}</span>
            </div>
            <div className="sm:hidden"><Price /></div>
          </div>
        </div>
      </article>
    );
  }

  return (
    <article
      className="group card-interactive overflow-hidden flex flex-col cursor-pointer hover:-translate-y-0.5"
      onClick={handleCardClick}
    >
      <div className="relative aspect-[4/3] bg-gray-100 dark:bg-surface-muted overflow-hidden">
        <img
          src={equipment.imageUrl}
          alt={displayName}
          loading="lazy" decoding="async"
          className="w-full h-full object-cover text-transparent transition-transform duration-700 group-hover:scale-105"
        />
        {!equipment.isAvailable && <div className="absolute inset-0 bg-gray-950/35" />}
        <div className="absolute top-3 left-3"><StatusBadge /></div>
        <div className="absolute top-2.5 right-2.5"><FavButton overlay /></div>
        {(equipment.images?.length || 0) > 1 && (
          <span className="absolute bottom-2.5 right-2.5 inline-flex items-center gap-1 text-[11px] font-medium text-white bg-black/45 backdrop-blur-sm rounded-full px-2 py-0.5 tabular">
            <Icons.Grid size={11} />{equipment.images!.length}
          </span>
        )}
      </div>

      <div className="p-4 sm:p-5 flex-1 flex flex-col">
        <div className="flex items-center justify-between gap-3 mb-2">
          <TypeLabel />
          <span className="inline-flex items-center gap-1 text-xs text-gray-500 dark:text-gray-400">
            <Icons.Pin size={14} />{equipment.city || '—'}
          </span>
        </div>

        <h3 className="text-lg font-semibold leading-snug m-0 line-clamp-2">{displayName}</h3>

        {displayDescription && (
          <div className="mt-2">
            <p className={`text-sm text-gray-500 dark:text-gray-400 m-0 ${isDescriptionExpanded ? '' : 'line-clamp-2'}`}>{displayDescription}</p>
            <ReadMore limit={100} />
          </div>
        )}

        <div className="mt-auto pt-4">
          <AiBlock />
          <div className="mt-4 pt-4 border-t border-gray-100 dark:border-white/[0.07] flex items-end justify-between gap-3">
            <Price large />
            {onRent && (
              <button onClick={(e) => { e.stopPropagation(); onRent(equipment); }} className={`inline-flex items-center gap-1 h-10 px-4 rounded-xl text-sm font-semibold transition-colors ${
                equipment.isAvailable
                  ? 'bg-brand-500 text-white group-hover:bg-brand-600 dark:group-hover:bg-brand-400'
                  : 'bg-gray-100 text-gray-600 dark:bg-white/[0.08] dark:text-gray-200'
              }`}>
                {equipment.isAvailable ? t('catalog.rent_btn') : t('catalog.book_btn')}
                <Icons.ChevronRight size={16} />
              </button>
            )}
          </div>
        </div>
      </div>
    </article>
  );
};
