import React, { useRef, useState, useEffect } from 'react';
import ReactDOM from 'react-dom';
import { Equipment, RentRequest, User, WaybillData } from '../types';
import html2canvas from 'html2canvas';
import { jsPDF } from 'jspdf';
import { Icons } from './Icons';
import { useBackToClose } from '../lib/mobile';
import { useLanguage } from '../context/LanguageContext';

interface WaybillModalProps {
  request: RentRequest;
  equipment: Equipment | undefined;
  customer: User | undefined; // Пользователь, который заказал
  onClose: () => void;
  onSave?: (data: WaybillData) => Promise<void>;
  /** Last saved waybill for the same machine: used to prefill crew fields */
  previous?: WaybillData;
}

export const WaybillModal: React.FC<WaybillModalProps> = ({ request, equipment, customer, onClose, onSave, previous }) => {
  const { t, locale } = useLanguage();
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
  const wd = request.waybillData;
  const [plate, setPlate] = useState(wd?.licensePlate || (equipment ? getLicensePlate(equipment.description) : ''));
  const [fuelBrand, setFuelBrand] = useState(wd?.fuelBrand || 'ДТ');
  const [workAddress, setWorkAddress] = useState(wd?.workAddress || '');
  const [organization, setOrganization] = useState(wd?.organization || previous?.organization || 'First Delivery Machinery');
  const [medicalCheck, setMedicalCheck] = useState(!!wd?.medicalCheck);
  const [techCheck, setTechCheck] = useState(!!wd?.techCheck);
  const [savedAt, setSavedAt] = useState<Date | null>(null);
  const [saveError, setSaveError] = useState<string | null>(null);

  useBackToClose(onClose);

  // Prefill crew from the previous waybill of this machine
  const canPrefill = !!previous && !wd && !driverName && !mechanicName;
  const prefill = () => {
    if (!previous) return;
    setDriverName(previous.driverName || '');
    setLicenseNumber(previous.licenseNumber || '');
    setMechanicName(previous.mechanicName || '');
    setDispatcherName(previous.dispatcherName || dispatcherName);
    if (previous.licensePlate) setPlate(previous.licensePlate);
    if (previous.fuelBrand) setFuelBrand(previous.fuelBrand);
    // the odometer and fuel left at return become today's start values
    if (previous.speedometerEnd) setSpeedometerStart(previous.speedometerEnd);
    if (previous.fuelEnd) setFuelStart(previous.fuelEnd);
  };

  // Live calculations
  const num = (v?: string) => { const n = parseFloat(String(v ?? '').replace(',', '.').replace(/\s/g, '')); return isNaN(n) ? null : n; };
  const mileage = num(speedometerEnd) !== null && num(speedometerStart) !== null ? num(speedometerEnd)! - num(speedometerStart)! : null;
  const fuelUsed = num(fuelStart) !== null && num(fuelEnd) !== null ? num(fuelStart)! + (num(fuelIssued) ?? 0) - num(fuelEnd)! : null;
  const hoursPlanned = Math.round(((new Date(request.endDate).getTime() - new Date(request.startDate).getTime()) / 3600000) * 10) / 10;
  const fmt1 = (n: number) => (Math.round(n * 10) / 10).toLocaleString('ru-RU');
  const required = [driverName, licenseNumber, mechanicName, dispatcherName, plate];
  const filled = required.filter(v => String(v || '').trim()).length;
  
  const [activeTab, setActiveTab] = useState<'edit' | 'preview'>('edit');
  const [isDownloading, setIsDownloading] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [scale, setScale] = useState(1);

  // Auto-scale for mobile
  useEffect(() => {
    const calculateScale = () => {
      if (activeTab === 'preview' || window.innerWidth >= 1024) {
        // On desktop the form panel takes the right 360px
        const viewportWidth = window.innerWidth >= 1024 ? window.innerWidth - 360 : window.innerWidth;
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
          setIsSaving(true); setSaveError(null); setSavedAt(null);
          try {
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
              notes,
              licensePlate: plate,
              fuelBrand,
              workAddress,
              organization,
              medicalCheck,
              techCheck
          });
          setSavedAt(new Date());
          } catch (e) {
            setSaveError(t('wb.save_failed'));
          } finally {
            setIsSaving(false);
          }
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
      alert(t('wb.pdf_failed'));
    } finally {
      setIsDownloading(false);
    }
  };

  const startDate = new Date(request.startDate);
  const dateStr = startDate.toLocaleDateString('ru-RU');
  const monthStr = startDate.toLocaleString('ru-RU', { month: 'long' });
  
  const licensePlate = plate || '_______';
  const customerName = customer?.companyName || customer?.name || request.userCompany || request.userName;
  const fullDate = (iso: string) => new Date(iso).toLocaleString('ru-RU', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' });

  return ReactDOM.createPortal(
    <div className="fixed inset-0 z-[10000] bg-gray-100 dark:bg-surface-canvas overflow-y-auto print:bg-white print:p-0">
      
      {/* HEADER */}
      <div className="fixed top-0 left-0 right-0 bg-white/90 dark:bg-surface/90 backdrop-blur-xl border-b border-gray-200 dark:border-white/[0.07] z-50 print:hidden" style={{ paddingTop: 'env(safe-area-inset-top)' }}>
         <div className="px-3 sm:px-4 h-14 flex justify-between items-center gap-2">
             <div className="flex items-center gap-2 min-w-0">
                 <button onClick={onClose} aria-label={t('ui.close')} title={t('ui.close')} className="w-10 h-10 -ml-1 rounded-full flex items-center justify-center text-gray-600 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-white/[0.06]"><Icons.ChevronLeft size={22} /></button>
                 <div className="min-w-0">
                   <div className="text-sm sm:text-base font-semibold text-gray-900 dark:text-gray-100 truncate"><span className="hidden sm:inline">{t('wb.title')} </span><span className="sm:hidden">{t('wb.short')} </span>№{request.id.slice(-6).toUpperCase()}</div>
                   <div className="text-[11px] text-gray-500 truncate">
                     {saveError ? <span className="text-red-500">{saveError}</span> : savedAt ? t('wb.saved_at', { time: savedAt.toLocaleTimeString(locale, { hour: '2-digit', minute: '2-digit' }) }) : t('wb.filled', { n: filled, total: required.length })}
                   </div>
                 </div>
             </div>
             <div className="flex gap-1.5 items-center shrink-0">
                 <div className="flex lg:hidden segmented">
                    <button onClick={() => setActiveTab('edit')} className={`segmented-item h-8 px-2.5 text-xs ${activeTab === 'edit' ? 'segmented-item-active' : ''}`}>{t('wb.tab_edit')}</button>
                    <button onClick={() => setActiveTab('preview')} className={`segmented-item h-8 px-2.5 text-xs ${activeTab === 'preview' ? 'segmented-item-active' : ''}`}>{t('wb.tab_view')}</button>
                 </div>
                 <button onClick={handleDownload} disabled={isDownloading} title={t('wb.download_pdf')} aria-label={t('wb.download_pdf')}
                   className="h-10 w-10 sm:w-auto sm:px-3.5 rounded-xl flex items-center justify-center gap-2 text-sm font-semibold bg-gray-100 text-gray-800 hover:bg-gray-200 dark:bg-white/[0.08] dark:text-gray-100 dark:hover:bg-white/[0.12] disabled:opacity-60">
                   <Icons.Download size={18} /><span className="hidden sm:inline">{isDownloading ? '…' : 'PDF'}</span>
                 </button>
                 <button onClick={handlePrint} title={t('wb.print')} aria-label={t('wb.print')}
                   className="hidden sm:flex h-10 px-3.5 rounded-xl items-center gap-2 text-sm font-semibold bg-gray-100 text-gray-800 hover:bg-gray-200 dark:bg-white/[0.08] dark:text-gray-100 dark:hover:bg-white/[0.12]">
                   <Icons.Requests size={18} />{t('wb.print')}
                 </button>
                 {onSave && (
                   <button onClick={handleSave} disabled={isSaving} title={t('ui.save')}
                     className="h-10 px-3.5 rounded-xl flex items-center gap-2 text-sm font-semibold bg-brand-500 text-white hover:bg-brand-600 disabled:opacity-60">
                     <Icons.Check size={18} /><span className="hidden sm:inline">{isSaving ? t('wb.saving') : t('ui.save')}</span>
                   </button>
                 )}
             </div>
         </div>
      </div>

      {/* INPUTS SIDEBAR (Responsive) */}
      <div className={`
        lg:fixed lg:top-20 lg:right-6 lg:w-80 lg:block lg:max-h-[calc(100vh-6rem)]
        w-full relative bg-white dark:bg-surface rounded-2xl border border-gray-200 dark:border-white/[0.07] print:hidden z-40
        overflow-y-auto custom-scrollbar mx-auto mt-[calc(4.5rem+env(safe-area-inset-top))] lg:mt-0 mb-6 lg:mb-0 max-w-md lg:max-w-none
        ${activeTab === 'edit' ? 'block' : 'hidden'}
      `}>
        {canPrefill && (
          <button onClick={prefill} className="w-full flex items-center gap-3 p-3.5 text-left bg-brand-500/10 border-b border-brand-500/20">
            <Icons.Repeat size={18} className="text-accent shrink-0" />
            <span className="text-sm"><span className="font-semibold text-gray-900 dark:text-gray-100">{t('wb.prefill')}</span><span className="block text-xs text-gray-500">{t('wb.prefill_sub')}</span></span>
          </button>
        )}
        <div className="p-4 space-y-5">
          <WbSection title={t('wb.s_doc')}>
            <div className="grid grid-cols-2 gap-2.5">
              <WbField label={t('wb.series')} value={series} onChange={setSeries} />
              <WbField label={t('wb.plate')} required value={plate} onChange={setPlate} placeholder="123 ABC 14" />
            </div>
            <WbField label={t('wb.org')} value={organization} onChange={setOrganization} />
            <WbField label={t('wb.address')} value={workAddress} onChange={setWorkAddress} placeholder={t('wb.address_ph')} />
          </WbSection>

          <WbSection title={t('wb.s_crew')}>
            <WbField label={t('wb.driver')} required value={driverName} onChange={setDriverName} autoComplete="name" />
            <WbField label={t('wb.license')} required value={licenseNumber} onChange={setLicenseNumber} />
            <div className="grid grid-cols-2 gap-2.5">
              <WbCheck label={t('wb.medical')} checked={medicalCheck} onChange={setMedicalCheck} />
              <WbCheck label={t('wb.tech')} checked={techCheck} onChange={setTechCheck} />
            </div>
          </WbSection>

          <WbSection title={t('wb.s_odo')} hint={mileage !== null ? (mileage < 0 ? t('wb.odo_neg') : t('wb.mileage', { n: fmt1(mileage) })) : undefined} warn={mileage !== null && mileage < 0}>
            <div className="grid grid-cols-2 gap-2.5">
              <WbField label={t('wb.out')} value={speedometerStart} onChange={setSpeedometerStart} numeric />
              <WbField label={t('wb.back')} value={speedometerEnd} onChange={setSpeedometerEnd} numeric />
            </div>
          </WbSection>

          <WbSection title={t('wb.s_fuel')} hint={fuelUsed !== null ? (fuelUsed < 0 ? t('wb.fuel_check') : t('wb.fuel_used', { n: fmt1(fuelUsed) })) : undefined} warn={fuelUsed !== null && fuelUsed < 0}>
            <div className="flex gap-1.5">
              {['ДТ', 'АИ-92', 'АИ-95', 'Газ'].map(b => (
                <button key={b} type="button" onClick={() => setFuelBrand(b)} className={`chip h-8 text-xs ${fuelBrand === b ? 'chip-active' : 'chip-idle'}`}>{b}</button>
              ))}
            </div>
            <div className="grid grid-cols-3 gap-2.5">
              <WbField label={t('wb.fuel_out')} value={fuelStart} onChange={setFuelStart} numeric />
              <WbField label={t('wb.fuel_issued')} value={fuelIssued} onChange={setFuelIssued} numeric />
              <WbField label={t('wb.fuel_back')} value={fuelEnd} onChange={setFuelEnd} numeric />
            </div>
          </WbSection>

          <WbSection title={t('wb.s_signs')}>
            <WbField label={t('wb.mechanic')} required value={mechanicName} onChange={setMechanicName} />
            <WbField label={t('wb.dispatcher')} required value={dispatcherName} onChange={setDispatcherName} />
          </WbSection>

          <WbSection title={t('wb.s_notes')}>
            <textarea value={notes} onChange={e => setNotes(e.target.value)} rows={3}
              className="field h-auto py-2.5 resize-none" placeholder={t('wb.notes_ph')} />
          </WbSection>
        </div>
      </div>

      {/* DOCUMENT CANVAS */}
      <div className={`
        lg:pt-24 pt-20 pb-12 lg:pr-[360px] px-4 flex justify-center print:p-0 print:block w-full overflow-x-hidden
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
                            <span className="font-bold border-b border-black flex-1 pl-2 pb-1">{organization}</span>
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
                            <span className="w-28 font-semibold pb-1">Период:</span>
                            <span className="font-bold border-b border-black flex-1 pl-2 pb-1">{fullDate(request.startDate)} — {fullDate(request.endDate)} ({fmt1(hoursPlanned)} ч)</span>
                        </div>
                        <div className="flex items-end">
                            <span className="w-28 font-semibold pb-1">Заказчик:</span>
                            <span className="font-bold border-b border-black flex-1 pl-2 pb-1">{customerName}</span>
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
                                <span className="border-b border-black flex-1 pl-2 pb-1 font-bold">{customerName}</span>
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
                                <td className="border-r border-black font-bold text-sm">{fullDate(request.startDate)}</td>
                                <td className="border-r border-black font-bold">{speedometerStart}</td>
                            </tr>
                            <tr className="h-10">
                                <td className="border-r border-black text-left px-2">Возврат в гараж</td>
                                <td className="border-r border-black font-bold text-sm">{fullDate(request.endDate)}</td>
                                <td className="border-r border-black font-bold">{speedometerEnd}</td>
                            </tr>
                            <tr className="border-t border-black h-8">
                                <td className="border-r border-black text-left px-2 font-semibold">Итого</td>
                                <td className="border-r border-black font-bold">{fmt1(hoursPlanned)} ч</td>
                                <td className="border-r border-black font-bold">{mileage !== null && mileage >= 0 ? `${fmt1(mileage)} км` : ''}</td>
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
                                <th className="p-2 font-bold">Расход</th>
                            </tr>
                        </thead>
                        <tbody>
                            <tr className="h-10 border-b border-black">
                                <td className="border-r border-black font-bold">{fuelBrand}</td>
                                <td className="border-r border-black font-bold">{fuelIssued}</td>
                                <td className="border-r border-black font-bold">{fuelStart}</td>
                                <td className="border-r border-black font-bold">{fuelEnd}</td>
                                <td className="font-bold">{fuelUsed !== null && fuelUsed >= 0 ? fmt1(fuelUsed) : ''}</td>
                            </tr>
                        </tbody>
                    </table>

                    <div className="p-3 space-y-3 mt-2 text-xs">
                        <div className="flex justify-between items-end">
                            <span className="pb-1">Водитель по состоянию здоровья допущен:</span>
                            <span className="border-b border-black w-32 pb-1 text-center font-bold">{medicalCheck ? `да, ${new Date(request.startDate).toLocaleDateString('ru-RU')}` : ''}</span>
                        </div>
                        <div className="flex justify-between items-end">
                            <span className="pb-1">Механик (выезд разрешен{techCheck ? ', ТС исправно' : ''}):</span>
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
                                    <p className="font-bold text-sm mb-1">{customerName}</p>
                                    {workAddress && <p className="mb-1">{workAddress}</p>}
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

const WbSection: React.FC<{ title: string; hint?: string; warn?: boolean; children: React.ReactNode }> = ({ title, hint, warn, children }) => (
  <fieldset className="space-y-2.5">
    <legend className="w-full flex items-baseline justify-between mb-2.5">
      <span className="text-xs font-semibold uppercase tracking-wide text-gray-500 dark:text-gray-400">{title}</span>
      {hint && <span className={`text-xs font-medium tabular ${warn ? 'text-error' : 'text-success'}`}>{hint}</span>}
    </legend>
    {children}
  </fieldset>
);

const WbField: React.FC<{ label: string; value: string; onChange: (v: string) => void; required?: boolean; numeric?: boolean; placeholder?: string; autoComplete?: string }> =
  ({ label, value, onChange, required, numeric, placeholder, autoComplete }) => (
  <label className="block min-w-0">
    <span className="block text-[11px] font-medium text-gray-500 dark:text-gray-400 mb-1 truncate">{label}{required && <span className="text-error"> *</span>}</span>
    <input
      type="text"
      inputMode={numeric ? 'decimal' : undefined}
      autoComplete={autoComplete || 'off'}
      value={value}
      placeholder={placeholder}
      onChange={e => onChange(e.target.value)}
      className={`field h-10 text-sm ${numeric ? 'tabular' : ''} ${required && !String(value || '').trim() ? 'border-warning/60 dark:border-warning/40' : ''}`}
    />
  </label>
);

const WbCheck: React.FC<{ label: string; checked: boolean; onChange: (v: boolean) => void }> = ({ label, checked, onChange }) => (
  <label className={`flex items-center gap-2 h-10 px-3 rounded-xl border text-xs font-medium cursor-pointer select-none transition-colors ${checked ? 'border-success/40 bg-success/10 text-success-dark dark:text-emerald-300' : 'border-gray-200 dark:border-white/[0.08] text-gray-600 dark:text-gray-300'}`}>
    <input type="checkbox" className="sr-only" checked={checked} onChange={e => onChange(e.target.checked)} />
    <span className={`w-4 h-4 rounded flex items-center justify-center shrink-0 ${checked ? 'bg-success text-white' : 'border border-gray-300 dark:border-white/20'}`}>{checked && <Icons.Check size={12} strokeWidth={3} />}</span>
    {label}
  </label>
);

export default WaybillModal;
