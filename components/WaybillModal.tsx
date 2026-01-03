
import React, { useRef, useState } from 'react';
import { Equipment, RentRequest, User, WaybillData } from '../types';
import html2canvas from 'html2canvas';
import { jsPDF } from 'jspdf';

interface WaybillModalProps {
  request: RentRequest;
  equipment: Equipment | undefined;
  customer: User | undefined; // Пользователь, который заказал
  onClose: () => void;
  onSave?: (data: WaybillData) => Promise<void>;
}

export const WaybillModal: React.FC<WaybillModalProps> = ({ request, equipment, customer, onClose, onSave }) => {
  const printRef = useRef<HTMLDivElement>(null);
  
  // Extract License Plate from description if possible
  const getLicensePlate = (desc: string) => {
    const match = desc.match(/(?:Гос\.?\s*номер|ГРН)[\s:]*([0-9A-Z\s]+)/i);
    return match ? match[1].trim() : '_______';
  };

  // State for editable fields, initialized from request data if available
  const [driverName, setDriverName] = useState(request.waybillData?.driverName || '');
  const [licenseNumber, setLicenseNumber] = useState(request.waybillData?.licenseNumber || '');
  const [mechanicName, setMechanicName] = useState(request.waybillData?.mechanicName || '');
  const [dispatcherName, setDispatcherName] = useState(request.waybillData?.dispatcherName || 'Администратор');
  
  const [isDownloading, setIsDownloading] = useState(false);
  const [isSaving, setIsSaving] = useState(false);

  const handlePrint = () => {
    window.print();
  };

  const handleSave = async () => {
      if(onSave) {
          setIsSaving(true);
          await onSave({
              driverName,
              licenseNumber,
              mechanicName,
              dispatcherName
          });
          setIsSaving(false);
          alert('Данные сохранены!');
      }
  };

  const handleDownload = async () => {
    if (!printRef.current) return;
    setIsDownloading(true);

    try {
      // 1. Capture the element
      const canvas = await html2canvas(printRef.current, {
        scale: 2, // Higher scale for better quality
        useCORS: true, // Needed for images
        logging: false,
        backgroundColor: '#ffffff'
      });

      const imgData = canvas.toDataURL('image/png');

      // 2. Create PDF (Landscape, A4)
      const pdf = new jsPDF('l', 'mm', 'a4');
      const pdfWidth = pdf.internal.pageSize.getWidth();
      const pdfHeight = pdf.internal.pageSize.getHeight();

      // 3. Add image to PDF, fitting the width
      pdf.addImage(imgData, 'PNG', 0, 0, pdfWidth, pdfHeight);

      // 4. Save
      pdf.save(`Путевой_лист_${request.id.slice(-6)}.pdf`);
    } catch (error) {
      console.error("Error generating PDF:", error);
      alert("Не удалось скачать PDF. Попробуйте использовать кнопку Печать -> Сохранить как PDF.");
    } finally {
      setIsDownloading(false);
    }
  };

  const startDate = new Date(request.startDate);
  const dateStr = startDate.toLocaleDateString('ru-RU');
  const monthStr = startDate.toLocaleString('ru-RU', { month: 'long' });
  
  const licensePlate = equipment ? getLicensePlate(equipment.description) : '_______';

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/80 backdrop-blur-sm overflow-y-auto print:bg-white print:static print:block print:p-0">
      
      {/* Controls (Hidden on Print) */}
      <div className="fixed top-4 right-4 flex gap-4 print:hidden z-50">
         {onSave && (
            <button 
                onClick={handleSave} 
                disabled={isSaving}
                className="bg-blue-600 text-white font-bold px-6 py-3 rounded-xl shadow-lg hover:bg-blue-700 transition-colors flex items-center gap-2 disabled:opacity-50"
            >
                {isSaving ? (
                     <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin"></div>
                ) : (
                    <svg xmlns="http://www.w3.org/2000/svg" className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M8 7H5a2 2 0 00-2 2v9a2 2 0 002 2h14a2 2 0 002-2V9a2 2 0 00-2-2h-3m-1 4l-3 3m0 0l-3-3m3 3V4" /></svg>
                )}
                Сохранить
            </button>
         )}

         <button 
          onClick={handleDownload} 
          disabled={isDownloading}
          className="bg-gray-800 text-white font-bold px-6 py-3 rounded-xl shadow-lg hover:bg-gray-700 transition-colors flex items-center gap-2 disabled:opacity-50"
        >
          {isDownloading ? (
             <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin"></div>
          ) : (
             <svg xmlns="http://www.w3.org/2000/svg" className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" /></svg>
          )}
          Скачать
        </button>

        <button 
          onClick={handlePrint} 
          className="bg-brand-yellow text-brand-dark font-bold px-6 py-3 rounded-xl shadow-lg hover:bg-yellow-400 transition-colors flex items-center gap-2"
        >
          <svg xmlns="http://www.w3.org/2000/svg" className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M17 17h2a2 2 0 002-2v-4a2 2 0 00-2-2H5a2 2 0 00-2 2v4a2 2 0 002 2h2m2 4h6a2 2 0 002-2v-4a2 2 0 00-2-2H9a2 2 0 00-2 2v4a2 2 0 002 2zm8-12V5a2 2 0 00-2-2H9a2 2 0 00-2 2v4h10z" /></svg>
          Печать
        </button>
        <button 
          onClick={onClose} 
          className="bg-white text-gray-900 font-bold px-6 py-3 rounded-xl shadow-lg hover:bg-gray-100 transition-colors"
        >
          Закрыть
        </button>
      </div>

      {/* Inputs (Hidden on Print) */}
      <div className="fixed top-4 left-4 bg-white p-4 rounded-xl shadow-lg w-80 space-y-3 print:hidden z-40">
        <h4 className="font-bold text-gray-900 mb-2">Заполните перед печатью:</h4>
        <input 
            type="text" 
            placeholder="ФИО Водителя"
            value={driverName}
            onChange={e => setDriverName(e.target.value)}
            className="w-full border p-2 rounded text-sm text-black"
        />
        <input 
            type="text" 
            placeholder="№ Удостоверения"
            value={licenseNumber}
            onChange={e => setLicenseNumber(e.target.value)}
            className="w-full border p-2 rounded text-sm text-black"
        />
        <input 
            type="text" 
            placeholder="ФИО Механика"
            value={mechanicName}
            onChange={e => setMechanicName(e.target.value)}
            className="w-full border p-2 rounded text-sm text-black"
        />
         <input 
            type="text" 
            placeholder="Диспетчер"
            value={dispatcherName}
            onChange={e => setDispatcherName(e.target.value)}
            className="w-full border p-2 rounded text-sm text-black"
        />
      </div>

      {/* The Waybill Document - Using [&_*]:text-black to force deep color inheritance */}
      <div ref={printRef} className="bg-white text-black dark:text-black [&_*]:text-black p-8 w-[297mm] min-h-[210mm] mx-auto shadow-2xl print:shadow-none print:w-full print:h-full print:m-0 text-xs font-serif leading-snug">
        
        {/* Header Right */}
        <div className="text-right mb-6">
            <p>Приложение 1</p>
            <p>к Правилам перевозок грузов</p>
            <p>автомобильным транспортом</p>
            <p className="font-bold mt-1 text-sm">Форма 4-п</p>
        </div>

        {/* Title Section */}
        <div className="flex border-b-2 border-black pb-2 mb-2">
            <div className="w-2/3 border-r-2 border-black pr-4">
                <div className="text-center mb-4">
                    <h1 className="text-2xl font-bold uppercase tracking-tight">ПУТЕВОЙ ЛИСТ ГРУЗОВОГО АВТОМОБИЛЯ № <span className="border-b-2 border-dashed border-black px-2 pb-1 inline-block min-w-[100px] text-center">{request.id.slice(-6).toUpperCase()}</span></h1>
                    <div className="flex justify-center gap-6 mt-3 text-sm items-end">
                        <span>Серия <span className="border-b border-black inline-block w-20"></span></span>
                        <span className="font-bold">"{startDate.getDate()}" {monthStr} {startDate.getFullYear()} г.</span>
                    </div>
                </div>

                <div className="space-y-2 text-sm">
                    <div className="flex items-end">
                        <span className="w-28 font-semibold pb-1">Организация:</span>
                        <span className="font-bold border-b border-black flex-1 pl-2 pb-1">First Delivery Machinery</span>
                    </div>
                    <div className="flex items-end">
                        <span className="w-28 font-semibold pb-1">Автомобиль:</span>
                        <span className="font-bold border-b border-black flex-1 pl-2 pb-1">{equipment?.name}</span>
                    </div>
                    <div className="flex items-end">
                        <span className="w-28 font-semibold pb-1">Гос. номер:</span>
                        <span className="font-bold border-b border-black w-40 pl-2 pb-1">{licensePlate}</span>
                    </div>
                    <div className="flex items-end">
                        <span className="w-28 font-semibold pb-1">Водитель:</span>
                        <span className="font-bold border-b border-black flex-1 pl-2 pb-1">{driverName}</span>
                    </div>
                    <div className="flex items-end">
                        <span className="w-28 font-semibold pb-1">Уд. личности:</span>
                        <span className="font-bold border-b border-black flex-1 pl-2 pb-1">{licenseNumber}</span>
                    </div>
                    <div className="flex items-end">
                        <span className="w-28 font-semibold pb-1">Заказчик:</span>
                        <span className="font-bold border-b border-black flex-1 pl-2 pb-1">{customer?.companyName || customer?.name}</span>
                    </div>
                </div>
            </div>

            {/* Talon Section */}
            <div className="w-1/3 pl-4 relative flex flex-col justify-between">
                <div>
                    <div className="text-center font-bold mb-4 border-b border-black pb-1 text-sm">ТАЛОН ЗАКАЗЧИКА</div>
                    <div className="mb-2 text-sm">К путевому листу № <span className="font-bold border-b border-black pb-0.5">{request.id.slice(-6).toUpperCase()}</span></div>
                    <div className="mb-4 text-sm">от <span className="font-bold">"{startDate.getDate()}" {monthStr} {startDate.getFullYear()} г.</span></div>
                    
                    <div className="space-y-2 text-sm">
                        <div className="flex items-end">
                            <span className="w-24 font-semibold pb-1">Заказчик:</span>
                            <span className="border-b border-black flex-1 pl-2 pb-1 font-bold">{customer?.companyName || customer?.name}</span>
                        </div>
                        <div className="flex items-end">
                            <span className="w-24 font-semibold pb-1">Автомобиль:</span>
                            <span className="border-b border-black flex-1 pl-2 pb-1 font-bold">{equipment?.name}</span>
                        </div>
                        <div className="flex items-end">
                            <span className="w-24 font-semibold pb-1">Гос. номер:</span>
                            <span className="border-b border-black flex-1 pl-2 pb-1 font-bold">{licensePlate}</span>
                        </div>
                    </div>
                </div>
            </div>
        </div>

        {/* Main Table Grid */}
        <div className="grid grid-cols-2 gap-0 border-2 border-black">
            
            {/* Left Column: Driver Task & Fuel */}
            <div className="border-r border-black">
                <div className="text-center font-bold border-b border-black bg-gray-100 print:bg-gray-100 py-1">РАБОТА ВОДИТЕЛЯ И АВТОМОБИЛЯ</div>
                
                <table className="w-full border-collapse text-center text-xs">
                    <thead>
                        <tr className="border-b border-black">
                            <th className="border-r border-black p-2 w-1/4 font-bold">Операция</th>
                            <th className="border-r border-black p-2 w-1/4 font-bold">Время (час, мин)</th>
                            <th className="border-r border-black p-2 w-1/4 font-bold">Показания спидометра</th>
                        </tr>
                    </thead>
                    <tbody>
                        <tr className="border-b border-black h-10">
                            <td className="border-r border-black text-left px-2">Выезд из гаража</td>
                            <td className="border-r border-black font-bold text-sm">{new Date(request.startDate).toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'})}</td>
                            <td className="border-r border-black">
                                <div className="border-b border-black w-3/4 mx-auto mt-4"></div>
                            </td>
                        </tr>
                        <tr className="h-10">
                            <td className="border-r border-black text-left px-2">Возврат в гараж</td>
                            <td className="border-r border-black font-bold text-sm">{new Date(request.endDate).toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'})}</td>
                            <td className="border-r border-black">
                                <div className="border-b border-black w-3/4 mx-auto mt-4"></div>
                            </td>
                        </tr>
                    </tbody>
                </table>

                <div className="text-center font-bold border-y border-black bg-gray-100 print:bg-gray-100 mt-0 py-1">ДВИЖЕНИЕ ГОРЮЧЕГО</div>
                <table className="w-full border-collapse text-center text-xs">
                    <thead>
                        <tr className="border-b border-black">
                            <th className="border-r border-black p-2 font-bold">Марка</th>
                            <th className="border-r border-black p-2 font-bold">Выдано</th>
                            <th className="border-r border-black p-2 font-bold">Остаток выезд</th>
                            <th className="border-r border-black p-2 font-bold">Остаток возврат</th>
                        </tr>
                    </thead>
                    <tbody>
                        <tr className="h-10 border-b border-black">
                            <td className="border-r border-black font-bold">ДТ</td>
                            <td className="border-r border-black"></td>
                            <td className="border-r border-black"></td>
                            <td className="border-r border-black"></td>
                        </tr>
                    </tbody>
                </table>

                <div className="p-3 space-y-3 mt-2 text-xs">
                    <div className="flex justify-between items-end">
                        <span className="pb-1">Водитель по состоянию здоровья допущен:</span>
                        <span className="border-b border-black w-32 pb-1"></span>
                    </div>
                    <div className="flex justify-between items-end">
                        <span className="pb-1">Механик (выезд разрешен):</span>
                        <span className="border-b border-black w-32 text-center font-bold pb-1">{mechanicName}</span>
                    </div>
                     <div className="flex justify-between items-end">
                        <span className="pb-1">Автомобиль принял (водитель):</span>
                        <span className="border-b border-black w-32 pb-1"></span>
                    </div>
                </div>
            </div>

            {/* Right Column: Assignment */}
            <div className="flex flex-col">
                <div className="text-center font-bold border-b border-black bg-gray-100 print:bg-gray-100 py-1">ЗАДАНИЕ ВОДИТЕЛЮ</div>
                <table className="w-full border-collapse text-center text-xs">
                    <thead>
                        <tr className="border-b border-black">
                            <th className="border-r border-black p-2 w-1/2 font-bold">В чье распоряжение (наименование, адрес)</th>
                            <th className="border-r border-black p-2 font-bold">Время прибытия</th>
                            <th className="p-2 font-bold">Время убытия</th>
                        </tr>
                    </thead>
                    <tbody>
                        <tr className="h-28 align-top">
                            <td className="border-r border-black p-2 text-left">
                                <p className="font-bold text-sm mb-1">{customer?.companyName || customer?.name}</p>
                                <p className="italic">{request.rentDetails}</p>
                            </td>
                            <td className="border-r border-black"></td>
                            <td></td>
                        </tr>
                    </tbody>
                </table>

                <div className="border-t border-black p-2 flex-1">
                     <p className="font-bold mb-2">Особые отметки:</p>
                     <div className="border-b border-black h-6 mb-2"></div>
                     <div className="border-b border-black h-6 mb-2"></div>
                </div>

                <div className="border-t border-black p-3 mt-auto">
                    <div className="flex justify-between items-end mt-4">
                        <span className="font-bold pb-1">Диспетчер:</span>
                        <span className="border-b border-black w-40 text-center font-bold pb-1">{dispatcherName}</span>
                    </div>
                </div>
            </div>
        </div>

        {/* Footer (Backside simulation for Talon) */}
        <div className="mt-8 border-t-2 border-dashed border-black pt-6">
             <h3 className="text-center font-bold mb-4 text-sm">ОБОРОТНАЯ СТОРОНА (ЗАПОЛНЯЕТСЯ ЗАКАЗЧИКОМ)</h3>
             <table className="w-full border-2 border-black border-collapse text-center text-xs">
                <thead>
                    <tr className="border-b border-black bg-gray-100 print:bg-gray-100">
                        <th className="border-r border-black p-2 font-bold">№ Ездки</th>
                        <th className="border-r border-black p-2 font-bold">Откуда</th>
                        <th className="border-r border-black p-2 font-bold">Куда</th>
                        <th className="border-r border-black p-2 font-bold">Наименование груза</th>
                        <th className="border-r border-black p-2 font-bold">Кол-во</th>
                        <th className="p-2 font-bold">Подпись отв. лица</th>
                    </tr>
                </thead>
                <tbody>
                    {[1, 2, 3, 4].map(i => (
                         <tr key={i} className="border-b border-black h-8">
                            <td className="border-r border-black">{i}</td>
                            <td className="border-r border-black"></td>
                            <td className="border-r border-black"></td>
                            <td className="border-r border-black"></td>
                            <td className="border-r border-black"></td>
                            <td></td>
                        </tr>
                    ))}
                </tbody>
             </table>
             
             <div className="flex justify-between mt-8 px-12">
                 <div className="text-center">
                     <div className="border-b border-black w-48 mb-1"></div>
                     <span className="text-[10px] uppercase">Подпись заказчика</span>
                 </div>
                 <div className="text-center">
                     <div className="border-b border-black w-48 mb-1"></div>
                     <span className="text-[10px] uppercase">Печать заказчика</span>
                 </div>
             </div>
        </div>

      </div>
    </div>
  );
};
