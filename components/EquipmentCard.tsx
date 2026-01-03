
import React, { useState } from 'react';
import { Equipment, EquipmentType, UserRole } from '../types';
import { generateEquipmentAdvice } from '../services/geminiService';
import { Tooltip } from './Tooltip';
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

  const [showFullAi, setShowFullAi] = useState(false);

  // Localized Content
  const displayName = language === 'kz' ? (equipment.name_kz || equipment.name) : language === 'en' ? (equipment.name_en || equipment.name) : equipment.name;
  const displayDescription = language === 'kz' ? (equipment.description_kz || equipment.description) : language === 'en' ? (equipment.description_en || equipment.description) : equipment.description;

  const handleAskAI = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (loadingAi) return;
    setLoadingAi(true);
    generateEquipmentAdvice(equipment).then(advice => {
      if (onUpdateAI) onUpdateAI(equipment.id, advice);
      setLoadingAi(false);
      // Optional: Show full summary immediately if needed, but the UI updates via prop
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
        default: return 'bg-gray-100 dark:bg-gray-700 text-gray-500 dark:text-gray-300';
    }
  };

  // Common click handler that opens the modal
  const handleCardClick = () => {
    if (onRent) {
      onRent(equipment);
    }
  };

  if (viewMode === 'LIST') {
    return (
      <div 
        className="group bg-white dark:bg-gray-900/40 rounded-3xl border border-gray-200 dark:border-gray-800 hover:border-brand-yellow/30 dark:hover:border-gray-700 transition-all flex items-center p-3 relative cursor-pointer active:scale-[0.98] shadow-sm dark:shadow-none"
        onClick={handleCardClick}
      >
        <div className="relative w-24 h-24 rounded-2xl overflow-hidden bg-gray-100 dark:bg-gray-800 flex-shrink-0">
          <img 
            src={equipment.imageUrl} 
            alt="" 
            className={`w-full h-full object-cover ${!equipment.isAvailable ? 'grayscale opacity-40' : ''}`}
          />
          {!equipment.isAvailable && (
            <div className="absolute inset-0 bg-black/40 flex items-center justify-center">
              <span className="text-[9px] font-black text-white bg-red-600 px-2 py-0.5 rounded-full uppercase">{t('catalog.busy')}</span>
            </div>
          )}
        </div>

        <div className="ml-4 flex-1 min-w-0 pr-12">
          <div className={`inline-block px-2 py-0.5 rounded-lg text-[10px] font-bold uppercase tracking-wider border mb-1.5 ${getTypeColor(equipment.type)}`}>
            {getTypeLabel(equipment.type)}
          </div>
          <h3 className="text-base font-bold text-gray-900 dark:text-white truncate mb-0.5">{displayName}</h3>
          <p className="text-xs text-gray-500 line-clamp-1 mb-2">{displayDescription}</p>
          
          {equipment.aiSummary ? (
            <div onClick={toggleFullAi} className="flex items-center gap-1.5 text-[10px] text-indigo-500 dark:text-indigo-400 italic cursor-pointer hover:underline">
              <span>✨</span>
              <span className="truncate">"{equipment.aiSummary}"</span>
            </div>
          ) : (
            <Tooltip content="Получить AI оценку">
                <button onClick={handleAskAI} className="text-[10px] text-gray-500 hover:text-brand-yellow flex items-center gap-1">
                <span className={loadingAi ? 'animate-spin' : ''}>✨</span>
                {loadingAi ? t('common.loading') : 'AI'}
                </button>
            </Tooltip>
          )}
        </div>

        <div className="absolute right-4 text-right">
           <div className="text-brand-yellow font-black text-base">{equipment.pricePerHour.toLocaleString()} ₸</div>
           <div className="text-[10px] text-gray-400 dark:text-gray-500 font-bold uppercase tracking-tighter">{t('catalog.per_hour')}</div>
        </div>
      </div>
    );
  }

  return (
    <div 
      className="group bg-white dark:bg-gray-900/40 rounded-[2rem] border border-gray-200 dark:border-gray-800 overflow-hidden flex flex-col transition-all active:scale-[0.98] cursor-pointer shadow-sm hover:shadow-md dark:shadow-none"
      onClick={handleCardClick}
    >
      <div className="relative aspect-[4/3] bg-gray-100 dark:bg-gray-800">
        <img 
          src={equipment.imageUrl} 
          alt="" 
          className={`w-full h-full object-cover transition-transform duration-500 group-hover:scale-105 ${!equipment.isAvailable ? 'grayscale opacity-40' : ''}`}
        />
        <div className="absolute top-4 left-4">
          <span className={`px-3 py-1 rounded-xl text-[10px] font-black uppercase tracking-wider border backdrop-blur-md ${getTypeColor(equipment.type)}`}>
            {getTypeLabel(equipment.type)}
          </span>
        </div>
        {!equipment.isAvailable && (
          <div className="absolute inset-0 bg-black/40 backdrop-blur-[2px] flex items-center justify-center">
             <div className="bg-red-600 text-white px-4 py-1.5 rounded-full font-black text-[10px] shadow-xl uppercase tracking-widest">{t('catalog.busy')}</div>
          </div>
        )}
      </div>
      
      <div className="p-5 flex-1 flex flex-col">
        {showFullAi && equipment.aiSummary && (
            <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm animate-fade-in" onClick={toggleFullAi}>
                <div className="bg-white dark:bg-gray-800 p-6 rounded-3xl max-w-md w-full shadow-2xl relative" onClick={e => e.stopPropagation()}>
                    <button onClick={toggleFullAi} className="absolute top-4 right-4 text-gray-400 hover:text-gray-600 dark:hover:text-gray-200">
                        <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12" /></svg>
                    </button>
                    <div className="flex items-center gap-3 mb-4 text-indigo-600 dark:text-indigo-400">
                        <span className="text-2xl">✨</span>
                        <h3 className="text-lg font-black uppercase tracking-wide">AI Анализ</h3>
                    </div>
                    <p className="text-gray-600 dark:text-gray-300 leading-relaxed text-sm whitespace-pre-wrap">
                        {equipment.aiSummary}
                    </p>
                </div>
            </div>
        )}
        <div className="flex justify-between items-start mb-2 gap-2">
          <h3 className="text-lg font-bold text-gray-900 dark:text-white leading-tight">{displayName}</h3>
          <div className="text-right flex-shrink-0">
            <span className="text-brand-yellow font-black text-lg block">{equipment.pricePerHour.toLocaleString()} ₸</span>
            <span className="text-[9px] text-gray-400 dark:text-gray-500 font-bold uppercase block -mt-1">{t('catalog.per_hour')}</span>
          </div>
        </div>
        <p className="text-sm text-gray-500 mb-4 line-clamp-2 leading-snug">{displayDescription}</p>
        
        <div className="mt-auto">
           {equipment.aiSummary ? (
             <div onClick={toggleFullAi} className="bg-indigo-50 dark:bg-indigo-500/5 p-3 rounded-2xl border border-indigo-100 dark:border-indigo-500/10 cursor-pointer hover:bg-indigo-100 dark:hover:bg-indigo-500/10 transition-colors">
               <p className="text-xs text-indigo-600 dark:text-indigo-400 leading-relaxed italic line-clamp-3">✨ "{equipment.aiSummary}"</p>
             </div>
           ) : (
             <Tooltip content="Сгенерировать краткое резюме с помощью ИИ" position="top">
                <button 
                onClick={handleAskAI}
                disabled={loadingAi}
                className="w-full h-10 rounded-xl border border-dashed border-gray-300 dark:border-gray-700 text-gray-500 hover:border-brand-yellow/30 hover:text-brand-yellow transition-all text-[11px] font-bold uppercase tracking-wider flex items-center justify-center gap-2"
                >
                <span>✨</span>
                {loadingAi ? t('common.loading') : 'AI Summary'}
                </button>
             </Tooltip>
           )}
        </div>
      </div>
    </div>
  );
};
