import React, { useRef, useState, useEffect } from 'react';
import ReactDOM from 'react-dom';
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

  // State for editable fields
  const [driverName, setDriverName] = useState(request.waybillData?.driverName || '');
  const [licenseNumber, setLicenseNumber] = useState(request.waybillData?.licenseNumber || '');
  const [mechanicName, setMechanicName] = useState(request.waybillData?.mechanicName || '');
  const [dispatcherName, setDispatcherName] = useState(request.waybillData?.dispatcherName || 'Администратор');
  
  // New Fields
  const [series, setSeries] = useState(request.waybillData?.series || '');
  const [speedometerStart, setSpeedometerStart] = useState(request.waybillData?.speedometerStart || '');
  const [speedometerEnd, setSpeedometerEnd] = useState(request.waybillData?.speedometerEnd || '');
  const [fuelIssued, setFuelIssued] = useState(request.waybillData?.fuelIssued || '');
  const [fuelStart, setFuelStart] = useState(request.waybillData?.fuelStart || '');
  const [fuelEnd, setFuelEnd] = useState(request.waybillData?.fuelEnd || '');
  const [notes, setNotes] = useState(request.waybillData?.notes || '');
  
  const [activeTab, setActiveTab] = useState<'edit' | 'preview'>('edit');
  const [isDownloading, setIsDownloading] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [scale, setScale] = useState(1);

  // Auto-scale for mobile
  useEffect(() => {
    const calculateScale = () => {
      if (activeTab === 'preview') {
        const viewportWidth = window.innerWidth;
        // 297mm is approx 1122px. We add some padding.
        const docWidth = 1140; 
        
        if (viewportWidth < docWidth) { 
           // Calculate scale to fit width with some margin
           const newScale = (viewportWidth - 32) / 1122;
           setScale(newScale);
        } else {
           setScale(1);
        }
      }
    };

    calculateScale();
    window.addEventListener('resize', calculateScale);
    return () => window.removeEventListener('resize', calculateScale);
  }, [activeTab]);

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
              dispatcherName,
              series,
              speedometerStart,
              speedometerEnd,
              fuelIssued,
              fuelStart,
              fuelEnd,
              notes
          });
          setIsSaving(false);
          alert('Данные сохранены!');
      }
  };

  const handleDownload = async () => {
    if (!printRef.current) return;
    setIsDownloading(true);

    try {
      // On phones the document is hidden while the "Ввод" tab is open; show it first,
      // otherwise html2canvas captures an empty element.
      if (printRef.current.offsetParent === null) {
        setActiveTab('preview');
        await new Promise((resolve) => setTimeout(resolve, 300));
      }
      const canvas = await html2canvas(printRef.current, {
        scale: 2,
        useCORS: true,
        logging: false,
        backgroundColor: '#ffffff',
        // Render as on a desktop, and undo the phone preview's scale() on the
        // cloned document, otherwise the PDF comes out garbled on phones.
        windowWidth: 1400,
        onclone: (doc) => {
          let el = doc.querySelector('[data-waybill-doc]') as HTMLElement | null;
          el = el?.parentElement ?? null;
          while (el && el !== doc.body) {
            el.style.transform = 'none';
            el.style.width = 'auto';
            el.style.height = 'auto';
            el = el.parentElement;
          }
        }
      });

      // JPEG keeps the file around 1–2 MB (PNG at scale 2 was ~20 MB).
      const imgData = canvas.toDataURL('image/jpeg', 0.9);
      const pdf = new jsPDF('l', 'mm', 'a4');
      const pdfWidth = pdf.internal.pageSize.getWidth();
      const pdfHeight = pdf.internal.pageSize.getHeight();

      pdf.addImage(imgData, 'JPEG', 0, 0, pdfWidth, pdfHeight);
      // Download through our own link so the file keeps its name and .pdf extension.
      const url = URL.createObjectURL(pdf.output('blob'));
      const link = document.createElement('a');
      link.href = url;
      link.download = `Putevoy_list_${request.id.slice(-6).toUpperCase()}.pdf`;
      document.body.appendChild(link);
      link.click();
      link.remove();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
    } catch (error) {
      console.error("Error generating PDF:", error);
      alert("Не удалось скачать PDF.");
    } finally {
      setIsDownloading(false);
    }
  };

  const startDate = new Date(request.startDate);
  const dateStr = startDate.toLocaleDateString('ru-RU');
  const monthStr = startDate.toLocaleString('ru-RU', { month: 'long' });
  
  const licensePlate = equipment ? getLicensePlate(equipment.description) : '_______';

  return ReactDOM.createPortal(
    <div className="fixed inset-0 z-[10000] bg-gray-100 dark:bg-surface-canvas overflow-y-auto print:bg-white print:p-0">
      
      {/* HEADER */}
      <div className="fixed top-0 left-0 right-0 bg-white dark:bg-surface border-b border-gray-200 dark:border-white/[0.07] shadow-sm z-50 print:hidden">
         <div className="px-4 py-3 flex justify-between items-center">
             <div className="flex items-center gap-3 overflow-hidden">
                 <h2 className="text-base sm:text-lg font-bold text-gray-900 dark:text-gray-100 flex items-center gap-2 truncate">
                    <span className="bg-brand-yellow px-1.5 py-0.5 rounded text-[10px] text-brand-dark shrink-0">ПЛ</span>
                    <span className="truncate">#{request.id.slice(-6).toUpperCase()}</span>
                 </h2>
             </div>

             <div className="flex gap-2 items-center">
                 {/* Mobile Tabs Switcher */}
                 <div className="flex lg:hidden bg-gray-100 dark:bg-white/[0.08] rounded-lg p-0.5 mr-2">
                    <button 
                        onClick={() => setActiveTab('edit')}
                        className={`px-3 py-1.5 rounded-md text-xs font-bold transition-all ${activeTab === 'edit' ? 'bg-white dark:bg-gray-600 shadow-sm text-brand-dark dark:text-gray-100' : 'text-gray-500 dark:text-gray-400'}`}
                    >
                        Ввод
                    </button>
                    <button 
                        onClick={() => setActiveTab('preview')}
                        className={`px-3 py-1.5 rounded-md text-xs font-bold transition-all ${activeTab === 'preview' ? 'bg-white dark:bg-gray-600 shadow-sm text-brand-dark dark:text-gray-100' : 'text-gray-500 dark:text-gray-400'}`}
                    >
                        Вид
                    </button>
                 </div>

                 {onSave && (
                    <button 
                        onClick={handleSave} 
                        disabled={isSaving}
                        className="bg-blue-600 hover:bg-blue-700 text-white p-2 sm:px-4 sm:py-2 rounded-lg font-bold text-sm flex items-center justify-center transition-all shadow-sm"
                        title="Сохранить"
                    >
                        <svg xmlns="http://www.w3.org/2000/svg" className="w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M19 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11l5 5v11a2 2 0 0 1-2 2z"></path><polyline points="17 21 17 13 7 13 7 21"></polyline><polyline points="7 3 7 8 15 8"></polyline></svg>
                        <span className="hidden sm:inline ml-2">{isSaving ? '...' : 'Сохранить'}</span>
                    </button>
                 )}
                 <button 
                    onClick={handleDownload} 
                    disabled={isDownloading}
                    className="bg-gray-900 hover:bg-gray-800 dark:bg-white/[0.12] dark:hover:bg-white/[0.18] text-white p-2 sm:px-4 sm:py-2 rounded-lg font-bold text-sm flex items-center justify-center transition-all shadow-sm disabled:opacity-60"
                    title="Скачать PDF"
                    aria-label="Скачать PDF"
                >
                    <svg xmlns="http://www.w3.org/2000/svg" className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" /><polyline points="7 10 12 15 17 10" /><line x1="12" y1="15" x2="12" y2="3" /></svg>
                    <span className="hidden sm:inline ml-2">{isDownloading ? '...' : 'PDF'}</span>
                </button>
                 <button 
                    onClick={handlePrint} 
                    className="bg-brand-yellow hover:bg-yellow-400 text-brand-dark p-2 sm:px-4 sm:py-2 rounded-lg font-bold text-sm flex items-center justify-center transition-all shadow-sm"
                    title="Печать"
                >
                    <svg xmlns="http://www.w3.org/2000/svg" className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M17 17h2a2 2 0 002-2v-4a2 2 0 00-2-2H5a2 2 0 00-2 2v4a2 2 0 002 2h2m2 4h6a2 2 0 002-2v-4a2 2 0 00-2-2H9a2 2 0 00-2 2v4a2 2 0 002 2zm8-12V5a2 2 0 00-2-2H9a2 2 0 00-2 2v4h10z" /></svg>
                    <span className="hidden sm:inline ml-2">Печать</span>
                </button>
                 <button 
                     onClick={onClose}
                     className="bg-gray-200 hover:bg-gray-300 dark:bg-white/[0.08] dark:hover:bg-gray-600 text-gray-900 dark:text-gray-100 p-2 sm:px-4 sm:py-2 rounded-lg font-bold text-sm transition-all shadow-sm flex items-center justify-center"
                     title="Закрыть"
                 >
                     <svg xmlns="http://www.w3.org/2000/svg" className="w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><line x1="18" y1="6" x2="6" y2="18"></line><line x1="6" y1="6" x2="18" y2="18"></line></svg>
                     <span className="hidden sm:inline ml-2">Закрыть</span>
                 </button>
             </div>
         </div>
      </div>

      {/* INPUTS SIDEBAR (Responsive) */}
      <div className={`
        lg:fixed lg:top-20 lg:right-6 lg:w-72 lg:block lg:max-h-[calc(100vh-6rem)] 
        w-full relative bg-white dark:bg-surface p-4 rounded-2xl shadow-xl border border-gray-200 dark:border-white/[0.07] print:hidden z-40 
        overflow-y-auto custom-scrollbar mx-auto mt-20 lg:mt-0 mb-6 lg:mb-0 max-w-md lg:max-w-none
        ${activeTab === 'edit' ? 'block' : 'hidden'}
      `}>
        <h4 className="font-bold text-gray-900 dark:text-gray-100 mb-4 text-sm uppercase tracking-wider sticky top-0 bg-white dark:bg-surface pb-2 border-b dark:border-white/[0.07] flex justify-between items-center">
            <span>Заполнить поля</span>
        </h4>
        <div className="space-y-4">
            <div>
                <label className="text-[10px] font-bold text-gray-400 uppercase mb-1 block">Серия</label>
                <input 
                    type="text" 
                    value={series}
                    onChange={e => setSeries(e.target.value)}
                    className="w-full border dark:border-white/[0.07] bg-gray-50 dark:bg-white/[0.04] p-2 rounded-lg text-sm text-gray-900 dark:text-gray-100 outline-none focus:border-brand-yellow"
                />
            </div>
            <div>
                <label className="text-[10px] font-bold text-gray-400 uppercase mb-1 block">Водитель</label>
                <input 
                    type="text" 
                    value={driverName}
                    onChange={e => setDriverName(e.target.value)}
                    className="w-full border dark:border-white/[0.07] bg-gray-50 dark:bg-white/[0.04] p-2 rounded-lg text-sm text-gray-900 dark:text-gray-100 outline-none focus:border-brand-yellow"
                />
            </div>
            <div>
                <label className="text-[10px] font-bold text-gray-400 uppercase mb-1 block">№ Удостоверения</label>
                <input 
                    type="text" 
                    value={licenseNumber}
                    onChange={e => setLicenseNumber(e.target.value)}
                    className="w-full border dark:border-white/[0.07] bg-gray-50 dark:bg-white/[0.04] p-2 rounded-lg text-sm text-gray-900 dark:text-gray-100 outline-none focus:border-brand-yellow"
                />
            </div>
            
            <div className="grid grid-cols-2 gap-2">
                 <div>
                    <label className="text-[10px] font-bold text-gray-400 uppercase mb-1 block">Спидометр (Выезд)</label>
                    <input 
                        type="text" 
                        value={speedometerStart}
                        onChange={e => setSpeedometerStart(e.target.value)}
                        className="w-full border dark:border-white/[0.07] bg-gray-50 dark:bg-white/[0.04] p-2 rounded-lg text-sm text-gray-900 dark:text-gray-100 outline-none focus:border-brand-yellow"
                    />
                 </div>
                 <div>
                    <label className="text-[10px] font-bold text-gray-400 uppercase mb-1 block">Спидометр (Возврат)</label>
                    <input 
                        type="text" 
                        value={speedometerEnd}
                        onChange={e => setSpeedometerEnd(e.target.value)}
                        className="w-full border dark:border-white/[0.07] bg-gray-50 dark:bg-white/[0.04] p-2 rounded-lg text-sm text-gray-900 dark:text-gray-100 outline-none focus:border-brand-yellow"
                    />
                 </div>
            </div>

            <div className="space-y-2 border-t dark:border-white/[0.07] pt-2">
                 <h5 className="text-xs font-bold text-gray-500 uppercase">Горючее</h5>
                 <div>
                    <label className="text-[10px] font-bold text-gray-400 uppercase mb-1 block">Выдано</label>
                    <input 
                        type="text" 
                        value={fuelIssued}
                        onChange={e => setFuelIssued(e.target.value)}
                        className="w-full border dark:border-white/[0.07] bg-gray-50 dark:bg-white/[0.04] p-2 rounded-lg text-sm text-gray-900 dark:text-gray-100 outline-none focus:border-brand-yellow"
                    />
                 </div>
                 <div className="grid grid-cols-2 gap-2">
                    <div>
                        <label className="text-[10px] font-bold text-gray-400 uppercase mb-1 block">Остаток (Выезд)</label>
                        <input 
                            type="text" 
                            value={fuelStart}
                            onChange={e => setFuelStart(e.target.value)}
                            className="w-full border dark:border-white/[0.07] bg-gray-50 dark:bg-white/[0.04] p-2 rounded-lg text-sm text-gray-900 dark:text-gray-100 outline-none focus:border-brand-yellow"
                        />
                    </div>
                    <div>
                        <label className="text-[10px] font-bold text-gray-400 uppercase mb-1 block">Остаток (Возврат)</label>
                        <input 
                            type="text" 
                            value={fuelEnd}
                            onChange={e => setFuelEnd(e.target.value)}
                            className="w-full border dark:border-white/[0.07] bg-gray-50 dark:bg-white/[0.04] p-2 rounded-lg text-sm text-gray-900 dark:text-gray-100 outline-none focus:border-brand-yellow"
                        />
                    </div>
                 </div>
            </div>

            <div className="border-t dark:border-white/[0.07] pt-2">
                <label className="text-[10px] font-bold text-gray-400 uppercase mb-1 block">Особые отметки</label>
                <textarea 
                    value={notes}
                    onChange={e => setNotes(e.target.value)}
                    className="w-full border dark:border-white/[0.07] bg-gray-50 dark:bg-white/[0.04] p-2 rounded-lg text-sm text-gray-900 dark:text-gray-100 outline-none focus:border-brand-yellow resize-none h-20"
                />
            </div>

            <div className="border-t dark:border-white/[0.07] pt-2">
                <label className="text-[10px] font-bold text-gray-400 uppercase mb-1 block">Механик</label>
                <input 
                    type="text" 
                    value={mechanicName}
                    onChange={e => setMechanicName(e.target.value)}
                    className="w-full border dark:border-white/[0.07] bg-gray-50 dark:bg-white/[0.04] p-2 rounded-lg text-sm text-gray-900 dark:text-gray-100 outline-none focus:border-brand-yellow"
                />
            </div>
            <div>
                <label className="text-[10px] font-bold text-gray-400 uppercase mb-1 block">Диспетчер</label>
                <input 
                    type="text" 
                    value={dispatcherName}
                    onChange={e => setDispatcherName(e.target.value)}
                    className="w-full border dark:border-white/[0.07] bg-gray-50 dark:bg-white/[0.04] p-2 rounded-lg text-sm text-gray-900 dark:text-gray-100 outline-none focus:border-brand-yellow"
                />
            </div>
        </div>
      </div>

      {/* DOCUMENT CANVAS */}
      <div className={`
        lg:pt-24 pt-20 pb-12 lg:pr-[320px] px-4 flex justify-center print:p-0 print:block w-full overflow-x-hidden
        ${activeTab === 'preview' ? 'block' : 'hidden lg:flex'}
      `}>
        <div 
             style={{ 
                 width: scale < 1 ? 1122 * scale : 'auto',
                 height: scale < 1 ? 794 * scale : 'auto'
             }}
             className="transition-all duration-300"
         >
            <div style={{ 
                transform: `scale(${scale})`, 
                transformOrigin: 'top left',
                width: '297mm' // Ensure the transform container matches the content width
            }}>
                <div ref={printRef} data-waybill-doc className="bg-white text-black dark:text-black [&_*]:text-black p-[10mm] w-[297mm] min-h-[210mm] shadow-2xl print:shadow-none print:w-full print:h-full print:m-0 text-xs font-serif leading-snug relative mx-auto">
            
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
                            <span>Серия <span className="border-b border-black inline-block w-20 text-center font-bold">{series}</span></span>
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
                                <td className="border-r border-black font-bold">{speedometerStart}</td>
                            </tr>
                            <tr className="h-10">
                                <td className="border-r border-black text-left px-2">Возврат в гараж</td>
                                <td className="border-r border-black font-bold text-sm">{new Date(request.endDate).toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'})}</td>
                                <td className="border-r border-black font-bold">{speedometerEnd}</td>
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
                                <td className="border-r border-black font-bold">{fuelIssued}</td>
                                <td className="border-r border-black font-bold">{fuelStart}</td>
                                <td className="border-r border-black font-bold">{fuelEnd}</td>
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
                         <div className="border-b border-black min-h-[1.5rem] mb-2 font-serif whitespace-pre-wrap">{notes}</div>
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
      </div>
    </div>
    </div>,
    document.body
  );
};

export default WaybillModal;
