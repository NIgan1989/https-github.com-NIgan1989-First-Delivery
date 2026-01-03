import React, { useState } from 'react';
import { Equipment, MaintenanceRecord } from '../types';

interface MaintenanceModalProps {
  equipment: Equipment;
  onClose: () => void;
  onSave: (date: string, description: string) => Promise<void>;
}

export const MaintenanceModal: React.FC<MaintenanceModalProps> = ({ equipment, onClose, onSave }) => {
  const [date, setDate] = useState(new Date().toISOString().split('T')[0]);
  const [description, setDescription] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!date) return;
    setLoading(true);
    await onSave(date, description);
    setLoading(false);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm p-4">
      <div className="bg-white dark:bg-gray-800 rounded-3xl p-6 w-full max-w-md shadow-2xl border border-gray-200 dark:border-gray-700 animate-slide-up">
        <div className="flex justify-between items-center mb-6">
          <h3 className="text-xl font-black text-gray-900 dark:text-white">Техническое обслуживание</h3>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-600 dark:hover:text-gray-200">
            <svg xmlns="http://www.w3.org/2000/svg" className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        <div className="mb-6">
          <h4 className="font-bold text-gray-900 dark:text-white mb-1">{equipment.name}</h4>
          <p className="text-xs text-gray-500 uppercase tracking-wider">{equipment.type}</p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-bold text-gray-500 uppercase tracking-wider mb-1">Дата проведения</label>
            <input 
              type="date" 
              required
              value={date}
              onChange={e => setDate(e.target.value)}
              className="w-full bg-gray-50 dark:bg-gray-700 border border-gray-200 dark:border-gray-600 rounded-xl p-3 text-gray-900 dark:text-white focus:ring-2 focus:ring-brand-yellow/50 outline-none"
            />
          </div>
          
          <div>
            <label className="block text-xs font-bold text-gray-500 uppercase tracking-wider mb-1">Описание работ</label>
            <textarea 
              rows={3}
              placeholder="Замена масла, фильтров..."
              value={description}
              onChange={e => setDescription(e.target.value)}
              className="w-full bg-gray-50 dark:bg-gray-700 border border-gray-200 dark:border-gray-600 rounded-xl p-3 text-gray-900 dark:text-white focus:ring-2 focus:ring-brand-yellow/50 outline-none"
            />
          </div>

          <div className="pt-4 flex gap-3">
            <button 
              type="button" 
              onClick={onClose}
              className="flex-1 py-3 rounded-xl bg-gray-100 dark:bg-gray-700 text-gray-900 dark:text-white font-bold hover:bg-gray-200 dark:hover:bg-gray-600 transition-colors"
            >
              Отмена
            </button>
            <button 
              type="submit" 
              disabled={loading}
              className="flex-1 py-3 rounded-xl bg-brand-yellow text-brand-dark font-bold hover:bg-yellow-400 transition-colors shadow-lg shadow-brand-yellow/20 disabled:opacity-50 flex justify-center"
            >
              {loading ? <div className="w-5 h-5 border-2 border-brand-dark/30 border-t-brand-dark rounded-full animate-spin"></div> : 'Сохранить'}
            </button>
          </div>
        </form>

        {/* History */}
        <div className="mt-8 pt-6 border-t border-gray-100 dark:border-gray-700">
          <h5 className="text-sm font-bold text-gray-900 dark:text-white mb-3">История обслуживания</h5>
          <div className="space-y-3 max-h-40 overflow-y-auto pr-2 custom-scrollbar">
            {equipment.maintenanceHistory && equipment.maintenanceHistory.length > 0 ? (
              equipment.maintenanceHistory.map((rec, idx) => (
                <div key={idx} className="flex gap-3 text-sm">
                  <span className="text-gray-400 font-mono text-xs pt-0.5">{new Date(rec.date).toLocaleDateString()}</span>
                  <span className="text-gray-700 dark:text-gray-300">{rec.description}</span>
                </div>
              ))
            ) : (
              <p className="text-xs text-gray-400 italic">История пуста</p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
