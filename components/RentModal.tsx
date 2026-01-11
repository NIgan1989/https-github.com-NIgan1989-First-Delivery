import React, { useState } from 'react';
import { Button } from './Button';
import { Input } from './Input';
import { Equipment, EquipmentType, RentRequest } from '../types';

interface RentModalProps {
  equipment: Equipment;
  existingRequests?: RentRequest[]; // New prop
  onClose: () => void;
  initialData?: RentRequest;
  onSubmit: (startDate: Date, endDate: Date, totalPrice: number, details: string) => void;
}

export const RentModal: React.FC<RentModalProps> = ({ equipment, existingRequests = [], onClose, onSubmit, initialData }) => {
  const toInputString = (date: Date) => {
    const pad = (n: number) => n < 10 ? '0' + n : n;
    return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
  };

  const [startStr, setStartStr] = useState<string>(toInputString(initialData ? new Date(initialData.startDate) : new Date(new Date().setHours(new Date().getHours() + 1, 0, 0, 0))));
  const [endStr, setEndStr] = useState<string>(toInputString(initialData ? new Date(initialData.endDate) : new Date(new Date().setHours(new Date().getHours() + 5, 0, 0, 0))));

  const startDate = new Date(startStr);
  const endDate = new Date(endStr);
  
  // Validation Logic
  const getOverlapError = () => {
    const relevantRequests = existingRequests.filter(req => 
        req.equipmentId === equipment.id && 
        req.status === 'APPROVED' && 
        req.id !== initialData?.id
    );

    const overlap = relevantRequests.find(req => {
        const reqStart = new Date(req.startDate);
        const reqEnd = new Date(req.endDate);
        return startDate < reqEnd && endDate > reqStart;
    });

    if (overlap) {
        const options: Intl.DateTimeFormatOptions = { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' };
        return `На выбранное время уже есть бронь (${new Date(overlap.startDate).toLocaleDateString('ru-RU', options)} — ${new Date(overlap.endDate).toLocaleDateString('ru-RU', options)})`;
    }
    return null;
  };

  const overlapError = getOverlapError();
  const diffMs = endDate.getTime() - startDate.getTime();
  const hoursCount = diffMs > 0 ? Math.ceil(diffMs / (1000 * 60 * 60)) : 0;
  const totalPrice = hoursCount * equipment.pricePerHour;

  const handleSubmit = () => {
    if (diffMs <= 0) {
      alert("Время окончания должно быть позже начала");
      return;
    }
    if (overlapError) {
        alert("Выбранное время занято");
        return;
    }
    const options: Intl.DateTimeFormatOptions = { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' };
    const details = `${hoursCount} ч. (${startDate.toLocaleDateString('ru-RU', options)} - ${endDate.toLocaleDateString('ru-RU', options)})`;
    onSubmit(startDate, endDate, totalPrice, details);
  };

  const isAvailable = equipment.isAvailable;
  const isEditable = true; // Always allow booking attempt (backend/logic should validate dates)
  const isDark = document.documentElement.classList.contains('dark');

  return (
    <div className="fixed inset-0 z-[100] flex items-end sm:items-center justify-center px-0 sm:px-4">
      <div className="absolute inset-0 bg-brand-dark-900/80 backdrop-blur-md animate-fade-in" onClick={onClose}></div>
      
      <div className="bg-white dark:bg-brand-dark-900 w-full max-w-lg rounded-t-[2.5rem] sm:rounded-[2.5rem] p-0 animate-slide-up sm:scale-100 shadow-2xl relative border border-gray-200 dark:border-brand-dark-700 transition-colors max-h-[90vh] flex flex-col overflow-hidden">
        <div className="absolute top-3 left-1/2 -translate-x-1/2 w-12 h-1 bg-gray-300 dark:bg-brand-dark-700 rounded-full sm:hidden z-10"></div>
        
        <div className="p-8 pb-0 overflow-y-auto custom-scrollbar flex-1">
            <header className="flex items-center gap-5 mb-6">
            <div className="relative group">
                <img src={equipment.imageUrl} className={`w-24 h-24 rounded-3xl object-cover bg-gray-200 dark:bg-brand-dark-800 shadow-xl ${!isAvailable && !initialData ? 'grayscale' : ''}`} alt=""/>
                {!isAvailable && !initialData && (
                    <div className="absolute -bottom-2 -right-2 bg-error text-white text-[10px] font-black uppercase px-2 py-1 rounded-lg shadow-md">
                        Занят
                    </div>
                )}
            </div>
            <div className="flex-1">
                <h3 className="text-xl font-display font-black text-gray-900 dark:text-white leading-tight mb-1">{equipment.name}</h3>
                <div className="flex items-center gap-2">
                <span className="text-brand-yellow-500 font-display font-black text-2xl">{equipment.pricePerHour.toLocaleString()} ₸</span>
                <span className="text-[10px] text-gray-500 font-bold uppercase">/ час</span>
                </div>
                {!isAvailable && (
                    <p className="text-orange-500 text-xs font-bold mt-2 bg-orange-500/10 inline-block px-3 py-1 rounded-lg">
                        ⚠️ Техника занята.
                    </p>
                )}
            </div>
            </header>

            {isEditable ? (
                <>
                    {/* Equipment Description Section */}
                    <div className="bg-brand-dark-50 dark:bg-brand-dark-800 border border-gray-200 dark:border-brand-dark-700 rounded-3xl p-5 mb-6">
                        <h4 className="text-xs font-black text-gray-400 uppercase tracking-widest mb-2">Описание</h4>
                        <p className="text-sm text-gray-700 dark:text-gray-300 leading-relaxed font-medium line-clamp-4 hover:line-clamp-none transition-all cursor-pointer">
                            {equipment.description || "Описание отсутствует"}
                        </p>
                        {equipment.aiSummary && (
                            <div className="mt-3 pt-3 border-t border-gray-200 dark:border-brand-dark-700">
                                <div className="flex items-center gap-2 mb-1">
                                    <span className="text-sm">✨</span>
                                    <span className="text-[10px] font-black text-indigo-500 uppercase tracking-widest">AI Совет</span>
                                </div>
                                <p className="text-xs text-indigo-700 dark:text-indigo-300 italic">"{equipment.aiSummary}"</p>
                            </div>
                        )}
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mb-6">
                        <Input
                            id="start-date"
                            name="start-date"
                            label="Начало аренды"
                            type="datetime-local"
                            value={startStr}
                            onChange={(e) => setStartStr(e.target.value)}
                            style={{ colorScheme: isDark ? 'dark' : 'light' }}
                        />
                        <Input
                            id="end-date"
                            name="end-date"
                            label="Окончание аренды"
                            type="datetime-local"
                            value={endStr}
                            onChange={(e) => setEndStr(e.target.value)}
                            style={{ colorScheme: isDark ? 'dark' : 'light' }}
                        />
                        {overlapError && (
                            <div className="col-span-1 sm:col-span-2 text-error text-xs font-bold bg-error/10 p-3 rounded-xl animate-pulse">
                                ⚠️ {overlapError}
                            </div>
                        )}
                    </div>

                    <div className="bg-brand-dark-50 dark:bg-brand-dark-800/50 p-5 rounded-3xl border border-gray-200 dark:border-brand-dark-700 mb-6">
                        <div className="flex justify-between items-center mb-1">
                        <span className="text-xs text-gray-500 font-bold uppercase">Длительность</span>
                        <span className={`font-black font-display ${diffMs <= 0 ? 'text-error' : 'text-gray-900 dark:text-white'}`}>{hoursCount} ч.</span>
                        </div>
                        <div className="h-px bg-gray-200 dark:bg-brand-dark-700 my-3"></div>
                        <div className="flex justify-between items-end">
                        <span className="text-xs text-gray-400 font-bold uppercase mb-1">Итого</span>
                        <span className="text-3xl font-display font-black text-brand-yellow-500 leading-none">{totalPrice.toLocaleString()} ₸</span>
                        </div>
                    </div>
                </>
            ) : (
                <div className="space-y-4 mb-8">
                    <div className="bg-brand-dark-50 dark:bg-brand-dark-800 border border-gray-200 dark:border-brand-dark-700 rounded-3xl p-6">
                        <h4 className="text-xs font-black text-gray-400 uppercase tracking-widest mb-3">Описание и характеристики</h4>
                        <p className="text-sm text-gray-700 dark:text-gray-300 leading-relaxed font-medium">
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
        </div>

        <div className="p-6 pt-4 bg-white dark:bg-brand-dark-900 border-t border-gray-100 dark:border-brand-dark-800/50 flex gap-3 z-20 shadow-[0_-10px_40px_rgba(0,0,0,0.1)]">
          <Button variant="secondary" className="flex-1 h-12 text-xs" onClick={onClose}>Закрыть</Button>
          {isEditable && (
            <Button variant="primary" className="flex-[2] h-12 text-xs" onClick={handleSubmit} disabled={diffMs <= 0 || !!overlapError}>
                {initialData ? 'Сохранить' : 'Забронировать'}
            </Button>
          )}
        </div>
      </div>
    </div>
  );
};