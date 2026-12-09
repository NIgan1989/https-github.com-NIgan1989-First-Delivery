import React from 'react';
import { Equipment, UserRole } from '../types';
import { useFavorites } from '../lib/rental';
import { EquipmentCard } from '../components/EquipmentCard';
import { Icons } from '../components/Icons';

interface Props {
  equipmentList: Equipment[];
  userRole: UserRole;
  onOpen: (eq: Equipment) => void;
  onRent: (eq: Equipment) => void;
  onNavigate: (view: string) => void;
}

export const FavoritesView: React.FC<Props> = ({ equipmentList, userRole, onOpen, onRent, onNavigate }) => {
  const { ids } = useFavorites();
  const items = equipmentList.filter(e => ids.includes(e.id));
  return (
    <div>
      <header className="page-header">
        <div>
          <h1 className="page-title">Избранное</h1>
          <p className="page-subtitle">{items.length ? `${items.length} техники — арендуйте в два касания` : 'Сохраняйте технику, к которой возвращаетесь'}</p>
        </div>
      </header>
      {items.length === 0 ? (
        <div className="empty-state">
          <span className="w-14 h-14 rounded-2xl bg-rose-50 text-rose-500 flex items-center justify-center mb-3"><Icons.Heart size={26} /></span>
          <p className="font-semibold text-gray-900 m-0">Здесь пока пусто</p>
          <p className="text-sm text-gray-500 mt-1 mb-4">Нажмите ♡ на карточке техники, и она появится здесь.</p>
          <button onClick={() => onNavigate('catalog')} className="h-11 px-5 rounded-full bg-gray-900 text-white text-sm font-semibold">Открыть каталог</button>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4">
          {items.map(e => <EquipmentCard key={e.id} equipment={e} userRole={userRole} onOpen={onOpen} onRent={onRent} viewMode={window.innerWidth < 640 ? 'LIST' : 'GRID'} />)}
        </div>
      )}
    </div>
  );
};
