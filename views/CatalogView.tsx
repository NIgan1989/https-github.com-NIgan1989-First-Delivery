
import React, { useState } from 'react';
import { EquipmentCard } from '../components/EquipmentCard';
import { Equipment, UserRole, EquipmentType } from '../types';
import { Tooltip } from '../components/Tooltip';

interface CatalogViewProps {
  equipmentList: Equipment[];
  userRole: UserRole;
  onRent: (equipment: Equipment) => void;
  onUpdateAI: (id: string, text: string) => void;
  onDelete?: (id: string) => void;
}

export const CatalogView: React.FC<CatalogViewProps> = ({ equipmentList, userRole, onRent, onUpdateAI, onDelete }) => {
  const [activeTab, setActiveTab] = useState<'ALL' | EquipmentType>('ALL');
  const [searchQuery, setSearchQuery] = useState('');
  const [sortOrder, setSortOrder] = useState<'ASC' | 'DESC' | null>(null);
  const [viewMode, setViewMode] = useState<'GRID' | 'LIST'>('GRID');

  let processedList = equipmentList.filter(e => {
    const matchesTab = activeTab === 'ALL' ? true : e.type === activeTab;
    const matchesSearch = e.name.toLowerCase().includes(searchQuery.toLowerCase());
    return matchesTab && matchesSearch;
  });

  if (sortOrder) {
    processedList = [...processedList].sort((a, b) => {
      return sortOrder === 'ASC' ? a.pricePerHour - b.pricePerHour : b.pricePerHour - a.pricePerHour;
    });
  }

  const tabs: Array<'ALL' | EquipmentType> = ['ALL', EquipmentType.HEAVY, EquipmentType.LIGHT, EquipmentType.CARS];

  return (
    <div className="pb-32 pt-8">
      <header className="mb-8 px-1">
        <h2 className="text-[30px] sm:text-4xl font-black text-gray-900 dark:text-white leading-tight mb-1">Техника</h2>
        <p className="text-gray-500 text-sm sm:text-base font-medium">Ваш надежный парк оборудования</p>
      </header>

      {/* Control Bar */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 mb-8">
        {/* Search */}
        <div className="lg:col-span-2 relative">
          <div className="absolute inset-y-0 left-4 flex items-center pointer-events-none text-gray-400 dark:text-gray-600">
            <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2.5"><path d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"/></svg>
          </div>
          <input 
            type="text"
            placeholder="Найти по названию..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full h-13 pl-12 pr-4 bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-2xl text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-brand-yellow/20 focus:border-brand-yellow/50 transition-all placeholder-gray-400 dark:placeholder-gray-600 font-medium shadow-sm"
          />
        </div>

        {/* View & Sort */}
        <div className="flex items-center justify-between lg:justify-end gap-3">
          <div className="flex p-1 bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-xl shadow-sm">
            <Tooltip content="Вид: Сетка">
                <button onClick={() => setViewMode('GRID')} className={`p-2 rounded-lg transition-all ${viewMode === 'GRID' ? 'bg-gray-100 dark:bg-gray-800 text-brand-yellow' : 'text-gray-400 dark:text-gray-600'}`}>
                <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2.5"><rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/></svg>
                </button>
            </Tooltip>
            <Tooltip content="Вид: Список">
                <button onClick={() => setViewMode('LIST')} className={`p-2 rounded-lg transition-all ${viewMode === 'LIST' ? 'bg-gray-100 dark:bg-gray-800 text-brand-yellow' : 'text-gray-400 dark:text-gray-600'}`}>
                <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2.5"><line x1="8" y1="6" x2="21" y2="6"/><line x1="8" y1="12" x2="21" y2="12"/><line x1="8" y1="18" x2="21" y2="18"/><circle cx="3" cy="6" r="1.5"/><circle cx="3" cy="12" r="1.5"/><circle cx="3" cy="18" r="1.5"/></svg>
                </button>
            </Tooltip>
          </div>

          <Tooltip content="Сортировать по цене">
            <button 
                onClick={() => setSortOrder(sortOrder === 'ASC' ? 'DESC' : sortOrder === 'DESC' ? null : 'ASC')}
                className={`h-12 px-5 rounded-xl border flex items-center gap-2 transition-all font-bold text-xs uppercase tracking-wider whitespace-nowrap ${
                sortOrder ? 'bg-brand-yellow/10 text-brand-yellow border-brand-yellow/20' : 'bg-white dark:bg-gray-900 text-gray-600 border-gray-200 dark:border-gray-800 shadow-sm'
                }`}
            >
                Цена {sortOrder === 'ASC' ? '↑' : sortOrder === 'DESC' ? '↓' : ''}
            </button>
          </Tooltip>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex gap-2 overflow-x-auto no-scrollbar py-1 mb-8">
        {tabs.map(tab => (
          <button
            key={tab}
            onClick={() => setActiveTab(tab)}
            className={`h-10 px-6 rounded-xl text-xs font-black uppercase tracking-widest whitespace-nowrap transition-all border ${
              activeTab === tab 
                ? 'bg-brand-yellow text-brand-dark border-brand-yellow shadow-lg shadow-brand-yellow/20' 
                : 'bg-white dark:bg-gray-900 text-gray-500 dark:text-gray-500 border-gray-200 dark:border-gray-800 hover:text-gray-800 dark:hover:text-gray-300 shadow-sm'
            }`}
          >
            {tab === 'ALL' ? 'Все категории' : tab === EquipmentType.HEAVY ? 'Грузоподъемные' : tab === EquipmentType.LIGHT ? 'Спецтехника' : 'Машины'}
          </button>
        ))}
      </div>

      {/* Grid Content */}
      <div className={viewMode === 'GRID' ? "grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6 lg:gap-8" : "flex flex-col gap-4 max-w-4xl mx-auto"}>
        {processedList.length > 0 ? (
          processedList.map(eq => (
            <EquipmentCard 
              key={eq.id} 
              equipment={eq} 
              userRole={userRole}
              onRent={() => onRent(eq)}
              onUpdateAI={onUpdateAI}
              onDelete={onDelete}
              viewMode={viewMode}
            />
          ))
        ) : (
          <div className="col-span-full text-center py-24 bg-white dark:bg-gray-900/50 rounded-[3rem] border border-dashed border-gray-300 dark:border-gray-800">
            <div className="text-6xl mb-4 grayscale opacity-20">🏗️</div>
            <p className="text-gray-500 dark:text-gray-600 font-bold uppercase tracking-widest text-sm">Техника в данной категории временно отсутствует</p>
          </div>
        )}
      </div>
    </div>
  );
};
