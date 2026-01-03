
import React, { useState } from 'react';
import { Button } from './Button';
import { Equipment, EquipmentType, RentRequest } from '../types';

interface RentModalProps {
  equipment: Equipment;
  onClose: () => void;
  initialData?: RentRequest;
  onSubmit: (startDate: Date, endDate: Date, totalPrice: number, details: string) => void;
}

export const RentModal: React.FC<RentModalProps> = ({ equipment, onClose, onSubmit, initialData }) => {
  const toInputString = (date: Date) => {
    const pad = (n: number) => n < 10 ? '0' + n : n;
    return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
  };

  const [startStr, setStartStr] = useState<string>(toInputString(initialData ? new Date(initialData.startDate) : new Date(new Date().setHours(new Date().getHours() + 1, 0, 0, 0))));
  const [endStr, setEndStr] = useState<string>(toInputString(initialData ? new Date(initialData.endDate) : new Date(new Date().setHours(new Date().getHours() + 5, 0, 0, 0))));

  const startDate = new Date(startStr);
  const endDate = new Date(endStr);
  const diffMs = endDate.getTime() - startDate.getTime();
  const hoursCount = diffMs > 0 ? Math.ceil(diffMs / (1000 * 60 * 60)) : 0;
  const totalPrice = hoursCount * equipment.pricePerHour;

  const handleSubmit = () => {
    if (diffMs <= 0) {
      alert("Время окончания должно быть позже начала");
      return;
    }
    const options: Intl.DateTimeFormatOptions = { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' };
    const details = `${hoursCount} ч. (${startDate.toLocaleDateString('ru-RU', options)} - ${endDate.toLocaleDateString('ru-RU', options)})`;
    onSubmit(startDate, endDate, totalPrice, details);
  };

  // Determine if we are in read-only mode (not available or viewing existing without edit intent, though initialData usually implies edit)
  const isAvailable = equipment.isAvailable;
  // If we are editing an existing request, we allow saving regardless of 'isAvailable' flag on the equipment itself (assuming checking own rental)
  const isEditable = isAvailable || !!initialData;

  // Check if dark mode is active to apply inline styles if class fails
  const isDark = document.documentElement.classList.contains('dark');

  return (
    <div className="fixed inset-0 z-[100] flex items-end sm:items-center justify-center px-0 sm:px-4">
      <div className="absolute inset-0 bg-black/70 backdrop-blur-md" onClick={onClose}></div>
      
      <div className="bg-white dark:bg-brand-dark w-full max-w-lg rounded-t-[2.5rem] sm:rounded-[2.5rem] p-8 pb-12 sm:pb-8 animate-modal-up sm:animate-none sm:scale-100 shadow-2xl relative border border-gray-200 dark:border-gray-800 transition-colors max-h-[90vh] overflow-y-auto no-scrollbar">
        <div className="absolute top-3 left-1/2 -translate-x-1/2 w-12 h-1 bg-gray-300 dark:bg-gray-800 rounded-full sm:hidden"></div>
        
        <header className="flex items-center gap-5 mb-6">
          <div className="relative">
            <img src={equipment.imageUrl} className={`w-24 h-24 rounded-3xl object-cover bg-gray-200 dark:bg-gray-800 shadow-xl ${!isAvailable && !initialData ? 'grayscale' : ''}`} alt=""/>
            {!isAvailable && !initialData && (
                <div className="absolute -bottom-2 -right-2 bg-red-500 text-white text-[10px] font-black uppercase px-2 py-1 rounded-lg shadow-md">
                    Занят
                </div>
            )}
          </div>
          <div className="flex-1">
            <h3 className="text-xl sm:text-2xl font-black text-gray-900 dark:text-white leading-tight mb-1">{equipment.name}</h3>
            <div className="flex items-center gap-2">
              <span className="text-brand-yellow font-black text-lg sm:text-xl">{equipment.pricePerHour.toLocaleString()} ₸</span>
              <span className="text-[10px] text-gray-500 font-bold uppercase">/ час</span>
            </div>
            {!isEditable && (
                 <p className="text-red-500 text-xs font-bold mt-1">В данный момент техника в аренде</p>
            )}
          </div>
        </header>

        {isEditable ? (
            <>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-8">
                    <div className="bg-gray-50 dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-2xl p-4 transition-colors">
                        <label className="block text-[10px] font-black text-gray-500 uppercase tracking-widest mb-2">Начало аренды</label>
                        <input 
                            type="datetime-local" 
                            value={startStr}
                            onChange={(e) => setStartStr(e.target.value)}
                            className="w-full bg-transparent text-gray-900 dark:text-white font-bold outline-none cursor-pointer dark:[color-scheme:dark]"
                            style={{ colorScheme: isDark ? 'dark' : 'light' }}
                        />
                    </div>
                    <div className="bg-gray-50 dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-2xl p-4 transition-colors">
                        <label className="block text-[10px] font-black text-gray-500 uppercase tracking-widest mb-2">Окончание аренды</label>
                        <input 
                            type="datetime-local" 
                            value={endStr}
                            onChange={(e) => setEndStr(e.target.value)}
                            className="w-full bg-transparent text-gray-900 dark:text-white font-bold outline-none cursor-pointer dark:[color-scheme:dark]"
                            style={{ colorScheme: isDark ? 'dark' : 'light' }}
                        />
                    </div>
                </div>

                <div className="bg-gray-100 dark:bg-gray-900/50 p-6 rounded-3xl border border-gray-200 dark:border-gray-800 mb-8">
                    <div className="flex justify-between items-center mb-1">
                    <span className="text-xs text-gray-500 font-bold uppercase">Общая длительность</span>
                    <span className={`font-black ${diffMs <= 0 ? 'text-red-500' : 'text-gray-900 dark:text-white'}`}>{hoursCount} ч.</span>
                    </div>
                    <div className="h-px bg-gray-300 dark:bg-gray-800 my-4"></div>
                    <div className="flex justify-between items-end">
                    <span className="text-xs text-gray-400 font-bold uppercase mb-1">К оплате (итого)</span>
                    <span className="text-3xl sm:text-4xl font-black text-brand-yellow leading-none">{totalPrice.toLocaleString()} ₸</span>
                    </div>
                </div>
            </>
        ) : (
            <div className="space-y-4 mb-8">
                <div className="bg-gray-50 dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-3xl p-6">
                    <h4 className="text-xs font-black text-gray-400 uppercase tracking-widest mb-3">Описание и характеристики</h4>
                    <p className="text-sm text-gray-700 dark:text-gray-300 leading-relaxed">
                        {equipment.description}
                    </p>
                </div>

                {equipment.aiSummary && (
                    <div className="bg-indigo-50 dark:bg-indigo-900/20 border border-indigo-100 dark:border-indigo-500/20 rounded-3xl p-6">
                        <h4 className="text-xs font-black text-indigo-400 uppercase tracking-widest mb-3 flex items-center gap-2">
                            <span>✨</span> AI Заключение
                        </h4>
                        <p className="text-sm text-indigo-800 dark:text-indigo-300 leading-relaxed italic">
                            "{equipment.aiSummary}"
                        </p>
                    </div>
                )}
            </div>
        )}

        <div className="flex gap-3">
          <Button variant="secondary" className="flex-1" onClick={onClose}>Закрыть</Button>
          {isEditable && (
            <Button variant="primary" className="flex-[2]" onClick={handleSubmit} disabled={diffMs <= 0}>
                {initialData ? 'Сохранить изменения' : 'Забронировать технику'}
            </Button>
          )}
        </div>
      </div>
    </div>
  );
};
