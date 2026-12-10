
import React, { useState, useEffect } from 'react';
import { EquipmentCard } from '../components/EquipmentCard';
import { Equipment, UserRole, EquipmentType } from '../types';
import { useLanguage } from '../context/LanguageContext';
import { Icons } from '../components/Icons';
import { useFavorites } from '../lib/rental';

interface CatalogViewProps {
  equipmentList: Equipment[];
  userRole: UserRole;
  onRent: (equipment: Equipment) => void;
  onUpdateAI: (id: string, text: string) => void;
  onDelete?: (id: string) => void;
  onOpen?: (equipment: Equipment) => void;
  isLoading?: boolean;
  /** Open with the «Избранное» filter on (from the home screen) */
  initialOnlyFav?: boolean;
}

// Approximate city centres, used for "Near me" when a unit has no exact coordinates.
const CITY_COORDS: Record<string, { lat: number; lng: number }> = {
  'павлодар': { lat: 52.2873, lng: 76.9674 },
  'атырау': { lat: 47.0945, lng: 51.9238 },
  'экибастуз': { lat: 51.7298, lng: 75.3266 },
  'алматы': { lat: 43.2389, lng: 76.8897 },
  'астана': { lat: 51.1694, lng: 71.4491 },
};

export const CatalogView: React.FC<CatalogViewProps> = ({ equipmentList, userRole, onRent, onUpdateAI, onDelete, onOpen, isLoading, initialOnlyFav = false }) => {
  const { t, language } = useLanguage();
  const { ids: favIds } = useFavorites();
  const [onlyFav, setOnlyFav] = useState(initialOnlyFav);
  const [activeTab, setActiveTab] = useState<'ALL' | EquipmentType>('ALL');
  const [searchQuery, setSearchQuery] = useState('');
  const [sortOrder, setSortOrder] = useState<'ASC' | 'DESC' | null>(null);
  // Phones default to the compact list; the choice is remembered
  const [viewMode, setViewModeState] = useState<'GRID' | 'LIST'>(() => {
    try {
      const saved = localStorage.getItem('fd_catalog_view');
      if (saved === 'GRID' || saved === 'LIST') return saved;
    } catch {}
    return typeof window !== 'undefined' && window.innerWidth < 640 ? 'LIST' : 'GRID';
  });
  const setViewMode = (m: 'GRID' | 'LIST') => {
    setViewModeState(m);
    try { localStorage.setItem('fd_catalog_view', m); } catch {}
  };
  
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
    // Use the unit's own coordinates, or fall back to the coordinates of its city
    // (most units have only a city set, so without this "Near me" hid everything).
    const cityCoords = e.city ? CITY_COORDS[e.city.trim().toLowerCase()] : undefined;
    const lat = e.latitude ?? cityCoords?.lat;
    const lng = e.longitude ?? cityCoords?.lng;
    if (isNearMeActive && userLocation && lat != null && lng != null) {
       const dist = getDistanceFromLatLonInKm(userLocation.lat, userLocation.lng, lat, lng);
       matchesGeo = dist < 50; // 50km radius
    } else if (isNearMeActive && (lat == null || lng == null)) {
       matchesGeo = false; // Hide items without location if Near Me is active
    }

    const matchesFav = !onlyFav || favIds.includes(e.id);
    return matchesTab && matchesSearch && matchesCity && matchesGeo && matchesFav;
  });

  if (sortOrder) {
    processedList = [...processedList].sort((a, b) => {
      return sortOrder === 'ASC' ? a.pricePerHour - b.pricePerHour : b.pricePerHour - a.pricePerHour;
    });
  }

  const tabs: Array<'ALL' | EquipmentType> = ['ALL', EquipmentType.HEAVY, EquipmentType.LIGHT, EquipmentType.CARS, EquipmentType.PARTNER];

  const getCategoryLabel = (type: 'ALL' | EquipmentType) => {
      switch(type) {
          case 'ALL': return t('common.all');
          case EquipmentType.HEAVY: return t('catalog.category_heavy');
          case EquipmentType.LIGHT: return t('catalog.category_light');
          case EquipmentType.CARS: return t('catalog.category_cars');
          case EquipmentType.PARTNER: return t('catalog.category_partner');
          default: return type;
      }
  }

  const availableCount = equipmentList.filter(e => e.isAvailable).length;
  const sortLabel = sortOrder === 'ASC' ? `${t('catalog.sort_price')} ↑` : sortOrder === 'DESC' ? `${t('catalog.sort_price')} ↓` : t('catalog.sort_price');

  return (
    <div>
      <header className="page-header !flex-row items-end">
        <div className="min-w-0">
          <h1 className="page-title">{t('catalog.title')}</h1>
          <p className="page-subtitle">
            {t('catalog.subtitle')} · <span className="text-gray-900 dark:text-gray-100 font-medium tabular">{availableCount}</span> {t('catalog.available_now')}
          </p>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <div className="segmented" role="group" aria-label="View">
            <button onClick={() => setViewMode('GRID')} aria-pressed={viewMode === 'GRID'} className={`segmented-item ${viewMode === 'GRID' ? 'segmented-item-active' : ''}`} aria-label="Grid"><Icons.Grid size={16} /></button>
            <button onClick={() => setViewMode('LIST')} aria-pressed={viewMode === 'LIST'} className={`segmented-item ${viewMode === 'LIST' ? 'segmented-item-active' : ''}`} aria-label="List"><Icons.List size={16} /></button>
          </div>
        </div>
      </header>

      {/* Search and filters */}
      <div className="flex flex-col md:flex-row gap-3 mb-4">
        <div className="relative flex-1">
          <Icons.Search size={18} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400 pointer-events-none" />
          <input
            type="search"
            placeholder={t('common.search')}
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="field pl-10 h-12"
            aria-label={t('common.search')}
          />
        </div>

        <div className="flex gap-2">
          <div className="relative flex-1 md:flex-none md:min-w-[180px]">
            <Icons.Pin size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400 pointer-events-none" />
            <select
              value={selectedCity}
              onChange={(e) => { setSelectedCity(e.target.value); setIsNearMeActive(false); }}
              className="field h-12 pl-9 pr-9 appearance-none cursor-pointer"
              aria-label={t('catalog.filter_city')}
            >
              {cities.map(city => (
                <option key={city || 'all'} value={city || 'ALL'}>
                  {city === 'ALL' ? t('catalog.filter_all_cities') : city}
                </option>
              ))}
            </select>
            <Icons.ChevronDown size={16} className="absolute right-3.5 top-1/2 -translate-y-1/2 text-gray-400 pointer-events-none" />
          </div>

          <button
            onClick={handleNearMe}
            aria-pressed={isNearMeActive}
            className={`h-12 px-3.5 rounded-xl border inline-flex items-center gap-2 text-sm font-medium whitespace-nowrap transition-colors ${
              isNearMeActive
                ? 'bg-gray-900 text-white border-gray-900 dark:bg-brand-500/[0.14] dark:text-brand-300 dark:border-brand-500/30'
                : 'bg-white dark:bg-white/[0.04] text-gray-700 dark:text-gray-300 border-gray-200 dark:border-white/[0.07] hover:border-gray-300 dark:hover:border-white/[0.14]'
            }`}
            title={t('catalog.near_me')}
          >
            <Icons.Locate size={18} />
            <span className="hidden sm:inline">{t('catalog.near_me')}</span>
          </button>

          <button
            onClick={() => setSortOrder(sortOrder === 'ASC' ? 'DESC' : sortOrder === 'DESC' ? null : 'ASC')}
            className={`h-12 px-3.5 rounded-xl border inline-flex items-center gap-2 text-sm font-medium whitespace-nowrap transition-colors ${
              sortOrder
                ? 'bg-gray-900 text-white border-gray-900 dark:bg-brand-500/[0.14] dark:text-brand-300 dark:border-brand-500/30'
                : 'bg-white dark:bg-white/[0.04] text-gray-700 dark:text-gray-300 border-gray-200 dark:border-white/[0.07] hover:border-gray-300 dark:hover:border-white/[0.14]'
            }`}
            title={sortLabel}
          >
            <Icons.Sort size={18} />
            <span className="hidden sm:inline">{sortLabel}</span>
          </button>
        </div>
      </div>

      {/* Category chips */}
      <div className="flex gap-2 overflow-x-auto no-scrollbar -mx-4 px-4 sm:mx-0 sm:px-0 pb-1 mb-6" role="tablist">
        {tabs.map(tab => {
          const count = tab === 'ALL' ? equipmentList.length : equipmentList.filter(e => e.type === tab).length;
          const active = activeTab === tab;
          return (
            <button
              key={tab}
              role="tab"
              aria-selected={active}
              onClick={() => setActiveTab(tab)}
              className={`chip ${active ? 'chip-active' : 'chip-idle'}`}
            >
              {getCategoryLabel(tab)}
              <span className={`text-xs tabular ${active ? 'opacity-70' : 'text-gray-400'}`}>{count}</span>
            </button>
          );
        })}
        {(favIds.length > 0 || onlyFav) && (
          <button
            onClick={() => setOnlyFav(!onlyFav)}
            aria-pressed={onlyFav}
            className={`chip ${onlyFav ? 'chip-active' : 'chip-idle'}`}
          >
            <Icons.Heart size={14} className={onlyFav ? 'fill-current' : 'text-rose-500'} />
            {t('x.favorites')}
            <span className={`text-xs tabular ${onlyFav ? 'opacity-70' : 'text-gray-400'}`}>{favIds.filter(id => equipmentList.some(e => e.id === id)).length}</span>
          </button>
        )}
      </div>

      {/* Results */}
      <div className={viewMode === 'GRID' ? "grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4 gap-4 lg:gap-6" : "flex flex-col gap-2.5 sm:gap-3 max-w-4xl"}>
        {isLoading && equipmentList.length === 0 ? (
          Array.from({ length: 6 }, (_, i) => (
            viewMode === 'GRID' ? (
              <div key={i} className="card overflow-hidden" aria-hidden="true">
                <div className="aspect-[4/3] skeleton rounded-none" />
                <div className="p-5 space-y-3"><div className="skeleton h-3 w-1/3" /><div className="skeleton h-5 w-4/5" /><div className="skeleton h-3 w-full" /><div className="skeleton h-9 w-full mt-4" /></div>
              </div>
            ) : (
              <div key={i} className="card p-2.5 sm:p-4 flex gap-3 sm:gap-4" aria-hidden="true">
                <div className="skeleton w-24 h-24 sm:w-40 sm:h-28 rounded-xl shrink-0" />
                <div className="flex-1 space-y-2.5 py-1"><div className="skeleton h-3 w-1/4" /><div className="skeleton h-4 w-3/4" /><div className="skeleton h-3 w-1/2" /><div className="skeleton h-6 w-1/3 mt-3" /></div>
              </div>
            )
          ))
        ) : processedList.length > 0 ? (
          processedList.map(eq => (
            <EquipmentCard 
              key={eq.id} 
              equipment={eq} 
              userRole={userRole}
              onRent={() => onRent(eq)}
              onUpdateAI={onUpdateAI}
              onDelete={onDelete}
              viewMode={viewMode}
              onOpen={onOpen}
            />
          ))
        ) : (
          <div className="empty-state">
            <span className="w-12 h-12 rounded-2xl bg-gray-100 dark:bg-surface text-gray-400 flex items-center justify-center mb-4"><Icons.Truck size={24} /></span>
            <h3 className="text-base font-semibold mb-1">{t('catalog.empty_title')}</h3>
            <p className="text-sm text-gray-500 max-w-xs m-0">{t('catalog.empty_desc')}</p>
            {(searchQuery || activeTab !== 'ALL' || selectedCity !== 'ALL' || isNearMeActive || onlyFav) && (
              <button
                onClick={() => { setSearchQuery(''); setActiveTab('ALL'); setSelectedCity('ALL'); setIsNearMeActive(false); setOnlyFav(false); }}
                className="mt-4 text-sm font-medium text-accent hover:underline"
              >
                {t('catalog.reset_filters')}
              </button>
            )}
          </div>
        )}
      </div>
    </div>
  );
};
