
import React, { useState, useEffect } from 'react';
import { EquipmentCard } from '../components/EquipmentCard';
import { Equipment, UserRole, EquipmentType } from '../types';
import { useLanguage } from '../context/LanguageContext';

interface CatalogViewProps {
  equipmentList: Equipment[];
  userRole: UserRole;
  onRent: (equipment: Equipment) => void;
  onUpdateAI: (id: string, text: string) => void;
  onDelete?: (id: string) => void;
}

export const CatalogView: React.FC<CatalogViewProps> = ({ equipmentList, userRole, onRent, onUpdateAI, onDelete }) => {
  const { t, language } = useLanguage();
  const [activeTab, setActiveTab] = useState<'ALL' | EquipmentType>('ALL');
  const [searchQuery, setSearchQuery] = useState('');
  const [sortOrder, setSortOrder] = useState<'ASC' | 'DESC' | null>(null);
  const [viewMode, setViewMode] = useState<'GRID' | 'LIST'>('GRID');
  
  // Filters
  const [selectedCity, setSelectedCity] = useState<string>('ALL');
  const [userLocation, setUserLocation] = useState<{lat: number, lng: number} | null>(null);
  const [isNearMeActive, setIsNearMeActive] = useState(false);

  // Extract unique cities (trim spaces and deduplicate properly)
  const cities = ['ALL', ...Array.from(new Set(
    equipmentList
      .map(e => e.city ? e.city.trim() : null) // Trim whitespace
      .filter(Boolean)
  ))];

  const handleNearMe = () => {
    if (isNearMeActive) {
      setIsNearMeActive(false);
      setUserLocation(null);
      return;
    }

    if ('geolocation' in navigator) {
      navigator.geolocation.getCurrentPosition(position => {
        setUserLocation({
          lat: position.coords.latitude,
          lng: position.coords.longitude
        });
        setIsNearMeActive(true);
        setSelectedCity('ALL'); // Reset city filter when using Near Me
      }, (error) => {
        console.error("Geo error:", error);
        alert(t('common.error'));
      });
    } else {
      alert("Geolocation is not supported");
    }
  };

  // Calculate distance in km (Haversine)
  const getDistanceFromLatLonInKm = (lat1: number, lon1: number, lat2: number, lon2: number) => {
    var R = 6371; // Radius of the earth in km
    var dLat = deg2rad(lat2-lat1);  // deg2rad below
    var dLon = deg2rad(lon2-lon1); 
    var a = 
      Math.sin(dLat/2) * Math.sin(dLat/2) +
      Math.cos(deg2rad(lat1)) * Math.cos(deg2rad(lat2)) * 
      Math.sin(dLon/2) * Math.sin(dLon/2)
      ; 
    var c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a)); 
    var d = R * c; // Distance in km
    return d;
  }

  const deg2rad = (deg: number) => {
    return deg * (Math.PI/180)
  }

  let processedList = equipmentList.filter(e => {
    const matchesTab = activeTab === 'ALL' ? true : e.type === activeTab;
    
    // Localization aware search
    const currentName = language === 'kz' ? (e.name_kz || e.name) : language === 'en' ? (e.name_en || e.name) : e.name;
    const matchesSearch = currentName.toLowerCase().includes(searchQuery.toLowerCase());
    
    // City Filter
    const matchesCity = selectedCity === 'ALL' || (e.city && e.city.trim() === selectedCity);

    // Geo Filter (e.g., within 50km)
    let matchesGeo = true;
    if (isNearMeActive && userLocation && e.latitude && e.longitude) {
       const dist = getDistanceFromLatLonInKm(userLocation.lat, userLocation.lng, e.latitude, e.longitude);
       matchesGeo = dist < 50; // 50km radius
    } else if (isNearMeActive && (!e.latitude || !e.longitude)) {
       matchesGeo = false; // Hide items without location if Near Me is active
    }

    return matchesTab && matchesSearch && matchesCity && matchesGeo;
  });

  if (sortOrder) {
    processedList = [...processedList].sort((a, b) => {
      return sortOrder === 'ASC' ? a.pricePerHour - b.pricePerHour : b.pricePerHour - a.pricePerHour;
    });
  }

  const tabs: Array<'ALL' | EquipmentType> = ['ALL', EquipmentType.HEAVY, EquipmentType.LIGHT, EquipmentType.CARS];

  const getCategoryLabel = (type: 'ALL' | EquipmentType) => {
      switch(type) {
          case 'ALL': return t('common.all');
          case EquipmentType.HEAVY: return t('catalog.category_heavy');
          case EquipmentType.LIGHT: return t('catalog.category_light');
          case EquipmentType.CARS: return t('catalog.category_cars');
          default: return type;
      }
  }

  return (
    <div className="pb-32 pt-8">
      <header className="mb-8 px-1">
        <h2 className="text-[30px] sm:text-4xl font-black text-gray-900 dark:text-white leading-tight mb-1">{t('catalog.title')}</h2>
        <p className="text-gray-500 text-sm sm:text-base font-medium">{t('catalog.subtitle')}</p>
      </header>

      {/* Control Bar */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 mb-8">
        {/* Search & Filters */}
        <div className="lg:col-span-2 flex flex-col sm:flex-row gap-3">
          <div className="relative flex-1">
            <div className="absolute inset-y-0 left-4 flex items-center pointer-events-none text-gray-400 dark:text-gray-600">
              <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2.5"><path d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"/></svg>
            </div>
            <input 
              type="text"
              placeholder={t('common.search')}
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full h-13 pl-12 pr-4 bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-2xl text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-brand-yellow/20 focus:border-brand-yellow/50 transition-all placeholder-gray-400 dark:placeholder-gray-600 font-medium shadow-sm"
            />
          </div>
          
          {/* City Filter */}
          <div className="relative min-w-[140px]">
             <select 
                value={selectedCity}
                onChange={(e) => { setSelectedCity(e.target.value); setIsNearMeActive(false); }}
                className="w-full h-13 pl-4 pr-8 bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-2xl text-gray-900 dark:text-white appearance-none outline-none focus:border-brand-yellow/50 font-medium shadow-sm"
             >
                {cities.map(city => (
                    <option key={city || 'all'} value={city || 'ALL'}>
                        {city === 'ALL' ? t('catalog.filter_all_cities') : city}
                    </option>
                ))}
             </select>
             <div className="absolute inset-y-0 right-4 flex items-center pointer-events-none text-gray-400">
                <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 9l-7 7-7-7" /></svg>
             </div>
          </div>

          {/* Near Me Button */}
          <button 
            onClick={handleNearMe}
            className={`h-13 px-4 rounded-2xl border flex items-center justify-center gap-2 transition-all font-bold text-xs uppercase tracking-wider whitespace-nowrap ${
                isNearMeActive 
                ? 'bg-brand-yellow text-brand-dark border-brand-yellow shadow-lg shadow-brand-yellow/20' 
                : 'bg-white dark:bg-gray-900 text-gray-600 dark:text-gray-400 border-gray-200 dark:border-gray-800 hover:bg-gray-50 dark:hover:bg-gray-800 shadow-sm'
            }`}
          >
            <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" /><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" /></svg>
            <span className="hidden sm:inline">{t('catalog.near_me')}</span>
          </button>
        </div>

        {/* View & Sort */}
        <div className="flex items-center justify-between lg:justify-end gap-3">
          <div className="flex p-1 bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-xl shadow-sm">
                <button onClick={() => setViewMode('GRID')} className={`p-2 rounded-lg transition-all ${viewMode === 'GRID' ? 'bg-gray-100 dark:bg-gray-800 text-brand-yellow' : 'text-gray-400 dark:text-gray-600'}`}>
                <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2.5"><rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/></svg>
                </button>
                <button onClick={() => setViewMode('LIST')} className={`p-2 rounded-lg transition-all ${viewMode === 'LIST' ? 'bg-gray-100 dark:bg-gray-800 text-brand-yellow' : 'text-gray-400 dark:text-gray-600'}`}>
                <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2.5"><line x1="8" y1="6" x2="21" y2="6"/><line x1="8" y1="12" x2="21" y2="12"/><line x1="8" y1="18" x2="21" y2="18"/><circle cx="3" cy="6" r="1.5"/><circle cx="3" cy="12" r="1.5"/><circle cx="3" cy="18" r="1.5"/></svg>
                </button>
          </div>

            <button 
                onClick={() => setSortOrder(sortOrder === 'ASC' ? 'DESC' : sortOrder === 'DESC' ? null : 'ASC')}
                className={`h-12 px-5 rounded-xl border flex items-center gap-2 transition-all font-bold text-xs uppercase tracking-wider whitespace-nowrap ${
                sortOrder ? 'bg-brand-yellow/10 text-brand-yellow border-brand-yellow/20' : 'bg-white dark:bg-gray-900 text-gray-600 border-gray-200 dark:border-gray-800 shadow-sm'
                }`}
            >
                {t('common.search')} {sortOrder === 'ASC' ? '↑' : sortOrder === 'DESC' ? '↓' : ''}
            </button>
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
            {getCategoryLabel(tab)}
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
