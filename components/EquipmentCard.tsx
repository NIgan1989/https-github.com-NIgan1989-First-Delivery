import React, { useState } from 'react';
import { Equipment, EquipmentType, UserRole } from '../types';
import { generateEquipmentAdvice } from '../services/geminiService';
import { useLanguage } from '../context/LanguageContext';

interface EquipmentCardProps {
  equipment: Equipment;
  onRent?: (equipment: Equipment) => void;
  onUpdateAI?: (id: string, text: string) => void;
  userRole: UserRole;
  onDelete?: (id: string) => void;
  viewMode?: 'GRID' | 'LIST';
}

export const EquipmentCard: React.FC<EquipmentCardProps> = ({ 
  equipment, 
  onRent, 
  userRole, 
  onUpdateAI, 
  onDelete,
  viewMode = 'GRID'
}) => {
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
          default: return 'Техника';
      }
  };

  const getTypeColor = (type: EquipmentType) => {
    switch (type) {
        case EquipmentType.HEAVY: return 'bg-orange-50 dark:bg-orange-500/10 text-orange-600 dark:text-orange-400 border-orange-200 dark:border-orange-500/20';
        case EquipmentType.LIGHT: return 'bg-blue-50 dark:bg-blue-500/10 text-blue-600 dark:text-blue-400 border-blue-200 dark:border-blue-500/20';
        case EquipmentType.CARS: return 'bg-green-50 dark:bg-green-500/10 text-green-600 dark:text-green-400 border-green-200 dark:border-green-500/20';
        default: return 'bg-gray-100 dark:bg-brand-dark-700 text-gray-500 dark:text-gray-300';
    }
  };

  const handleCardClick = () => {
    if (onRent) {
      onRent(equipment);
    }
  };

  if (viewMode === 'LIST') {
    return (
      <div 
        className="group bg-white dark:bg-brand-dark-800/60 backdrop-blur-md rounded-3xl border border-gray-100 dark:border-brand-dark-700 hover:border-brand-yellow-500/50 transition-all flex items-center p-4 relative cursor-pointer active:scale-[0.99] shadow-sm hover:shadow-lg hover:shadow-brand-yellow-500/10"
        onClick={handleCardClick}
      >
        <div className="relative w-32 h-32 rounded-2xl overflow-hidden bg-gray-100 dark:bg-brand-dark-900 flex-shrink-0">
          <img 
            src={equipment.imageUrl} 
            alt="" 
            className={`w-full h-full object-cover transition-transform duration-500 group-hover:scale-110`}
          />
          {!equipment.isAvailable && (
            <div className="absolute inset-0 bg-black/40 backdrop-blur-sm flex items-center justify-center">
              <span className="text-[10px] font-black text-white bg-error/90 px-2 py-1 rounded-lg uppercase tracking-wider shadow-sm">{t('catalog.busy')}</span>
            </div>
          )}
        </div>

        <div className="ml-6 flex-1 min-w-0 pr-24">
          <div className={`inline-flex items-center px-2.5 py-1 rounded-lg text-[10px] font-black uppercase tracking-widest border mb-3 ${getTypeColor(equipment.type)}`}>
            {getTypeLabel(equipment.type)}
          </div>
          <h3 className="text-xl font-display font-bold text-gray-900 dark:text-white truncate mb-2 group-hover:text-brand-yellow-500 transition-colors">{displayName}</h3>
          <div className="relative">
              <p className={`text-sm text-gray-500 dark:text-gray-400 mb-2 leading-relaxed font-medium transition-all duration-300 ${isDescriptionExpanded ? '' : 'line-clamp-1'}`}>
                  {displayDescription}
              </p>
              {displayDescription && displayDescription.length > 80 && (
                  <button 
                      onClick={(e) => { e.stopPropagation(); setIsDescriptionExpanded(!isDescriptionExpanded); }}
                      className="text-[10px] font-bold text-brand-yellow-500 uppercase tracking-wider hover:underline mb-2"
                  >
                      {isDescriptionExpanded ? 'Свернуть' : 'Читать далее'}
                  </button>
              )}
          </div>
          
          {currentAiSummary ? (
            <div onClick={toggleFullAi} className="flex items-center gap-2 text-xs text-indigo-500 dark:text-indigo-400 font-medium cursor-pointer hover:underline decoration-indigo-300">
              <span className="text-base">✨</span>
              <span className="truncate">"{currentAiSummary}"</span>
            </div>
          ) : (
              <button onClick={handleAskAI} className="text-xs text-gray-400 hover:text-brand-yellow-500 flex items-center gap-1.5 font-bold uppercase tracking-wider transition-colors">
              <span className={loadingAi ? 'animate-spin' : ''}>✨</span>
              {loadingAi ? t('common.loading') : 'AI Info'}
              </button>
          )}
        </div>

        <div className="absolute right-6 top-1/2 -translate-y-1/2 text-right">
           <div className="text-brand-dark-900 dark:text-white font-display font-black text-2xl tracking-tight">{equipment.pricePerHour.toLocaleString()} <span className="text-brand-yellow-500">₸</span></div>
           <div className="text-[10px] text-gray-400 dark:text-gray-500 font-bold uppercase tracking-widest mt-1">{t('catalog.per_hour')}</div>
        </div>
      </div>
    );
  }

  return (
    <div 
      className="group bg-white dark:bg-brand-dark-800/60 backdrop-blur-md rounded-[2rem] border border-gray-100 dark:border-brand-dark-700/50 overflow-hidden flex flex-col transition-all active:scale-[0.98] cursor-pointer shadow-soft hover:shadow-2xl hover:shadow-brand-yellow-500/10 hover:-translate-y-1 duration-300"
      onClick={handleCardClick}
    >
      <div className="relative aspect-[4/3] bg-gray-100 dark:bg-brand-dark-900 overflow-hidden">
        <img 
          src={equipment.imageUrl} 
          alt="" 
          className={`w-full h-full object-cover transition-transform duration-700 group-hover:scale-110`}
        />
        
        {/* Badges */}
        <div className="absolute top-4 left-4 flex gap-2">
          <span className={`px-3 py-1.5 rounded-xl text-[10px] font-black uppercase tracking-wider border backdrop-blur-md shadow-sm ${getTypeColor(equipment.type)}`}>
            {getTypeLabel(equipment.type)}
          </span>
        </div>

        {/* Status Badge */}
        <div className="absolute top-4 right-4">
             {equipment.isAvailable ? (
                <div className="bg-success/90 backdrop-blur-md text-white px-3 py-1.5 rounded-xl font-black text-[10px] shadow-sm uppercase tracking-widest flex items-center gap-1.5">
                    <span className="w-1.5 h-1.5 rounded-full bg-white animate-pulse"></span>
                    {t('catalog.available')}
                </div>
             ) : (
                <div className="bg-error/90 backdrop-blur-md text-white px-3 py-1.5 rounded-xl font-black text-[10px] shadow-sm uppercase tracking-widest flex items-center gap-1.5">
                    <span className="w-1.5 h-1.5 rounded-full bg-white"></span>
                    {t('catalog.busy')}
                </div>
             )}
        </div>
        
        {/* Gradient Overlay */}
        <div className="absolute inset-0 bg-gradient-to-t from-brand-dark-900/80 via-transparent to-transparent opacity-60 group-hover:opacity-40 transition-opacity"></div>
      </div>
      
      <div className="p-6 flex-1 flex flex-col relative">
        <div className="flex justify-between items-start mb-3 gap-3">
          <div className="flex-1 min-w-0">
             <h3 className="text-xl sm:text-2xl font-display font-black text-gray-900 dark:text-white leading-tight group-hover:text-brand-yellow-500 transition-colors line-clamp-2">{displayName}</h3>
          </div>
        </div>
        
        <div className="flex items-center justify-between mb-5">
            <div className="flex items-center gap-2 text-xs font-bold text-gray-400 uppercase tracking-wider">
                <svg className="w-4 h-4 text-gray-300 dark:text-gray-600" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z"/><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15 11a3 3 0 11-6 0 3 3 0 016 0z"/></svg>
                {equipment.city || 'Алматы'}
            </div>
            <div className="text-right">
                <span className="text-brand-dark-900 dark:text-white font-display font-black text-xl block leading-none">{equipment.pricePerHour.toLocaleString()} <span className="text-brand-yellow-500">₸</span></span>
                <span className="text-[9px] text-gray-400 font-bold uppercase tracking-widest block mt-0.5">{t('catalog.per_hour')}</span>
            </div>
        </div>

        <div className="relative">
            <p className={`text-sm text-gray-500 dark:text-gray-400 mb-2 leading-relaxed font-medium border-t border-gray-100 dark:border-brand-dark-700 pt-4 transition-all duration-300 ${isDescriptionExpanded ? '' : 'line-clamp-2'}`}>
                {displayDescription}
            </p>
            {displayDescription && displayDescription.length > 100 && (
                <button 
                    onClick={(e) => { e.stopPropagation(); setIsDescriptionExpanded(!isDescriptionExpanded); }}
                    className="text-[10px] font-bold text-brand-yellow-500 uppercase tracking-wider hover:underline mb-6"
                >
                    {isDescriptionExpanded ? 'Свернуть' : 'Читать далее'}
                </button>
            )}
            {!displayDescription || displayDescription.length <= 100 && <div className="mb-6"></div>}
        </div>
        
        <div className="mt-auto">
           {currentAiSummary ? (
             <div onClick={toggleFullAi} className="bg-indigo-50 dark:bg-indigo-500/10 p-4 rounded-2xl border border-indigo-100 dark:border-indigo-500/20 cursor-pointer group/ai hover:bg-indigo-100 dark:hover:bg-indigo-500/20 transition-all">
               <div className="flex items-center gap-2 mb-1.5">
                   <span className="text-lg group-hover/ai:scale-110 transition-transform">✨</span>
                   <span className="text-[10px] font-black uppercase tracking-widest text-indigo-400">AI Совет</span>
               </div>
               <p className="text-xs text-indigo-700 dark:text-indigo-300 leading-relaxed italic line-clamp-2 group-hover/ai:line-clamp-none transition-all">"{currentAiSummary}"</p>
             </div>
           ) : (
                <button 
                onClick={handleAskAI}
                disabled={loadingAi}
                className="w-full h-12 rounded-2xl border-2 border-dashed border-gray-200 dark:border-brand-dark-700 text-gray-400 hover:border-brand-yellow-500 hover:text-brand-dark-900 hover:bg-brand-yellow-500/10 transition-all text-xs font-black uppercase tracking-widest flex items-center justify-center gap-2 group/btn"
                >
                <span className="group-hover/btn:scale-110 transition-transform">✨</span>
                {loadingAi ? t('common.loading') : 'AI Summary'}
                </button>
           )}
        </div>
      </div>
    </div>
  );
};