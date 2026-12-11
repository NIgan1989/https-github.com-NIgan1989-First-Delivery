import React, { useEffect } from 'react';
import { Equipment, EquipmentType, RentRequest, RequestStatus } from '../types';
import { useLanguage } from '../context/LanguageContext';
import { Icons, WhatsAppIcon } from './Icons';
import { Button } from './Button';
import { AvailabilityCalendar } from './AvailabilityCalendar';
import { PhotoGallery } from './PhotoGallery';
import { useBackToClose, useDragToClose, haptic } from '../lib/mobile';
import { useFavorites, maintenanceDue, hoursOf } from '../lib/rental';
import { SUPPORT_WHATSAPP_URL } from './navItems';

interface Props {
  equipment: Equipment;
  requests: RentRequest[];
  isAdmin: boolean;
  onClose: () => void;
  onRent: (eq: Equipment) => void;
  onEdit?: (eq: Equipment) => void;
}

/** Equipment detail: photo, description, 2-week availability, and for admins rental + service history */
export const EquipmentSheet: React.FC<Props> = ({ equipment, requests, isAdmin, onClose, onRent, onEdit }) => {
  const { t, language, locale } = useLanguage();
  const { isFav, toggle } = useFavorites();
  const fav = isFav(equipment.id);
  const name = language === 'kz' ? (equipment.name_kz || equipment.name) : language === 'en' ? (equipment.name_en || equipment.name) : equipment.name;
  const desc = language === 'kz' ? (equipment.description_kz || equipment.description) : language === 'en' ? (equipment.description_en || equipment.description) : equipment.description;
  const typeLabel = { [EquipmentType.HEAVY]: t('catalog.category_heavy'), [EquipmentType.LIGHT]: t('catalog.category_light'), [EquipmentType.CARS]: t('catalog.category_cars'), [EquipmentType.PARTNER]: t('catalog.category_partner') }[equipment.type];

  const history = requests
    .filter(r => r.equipmentId === equipment.id && r.status === RequestStatus.APPROVED)
    .sort((a, b) => +new Date(b.startDate) - +new Date(a.startDate));
  const totalHours = Math.round(history.reduce((s, r) => s + hoursOf(r), 0));
  const totalMoney = history.reduce((s, r) => s + r.totalPrice, 0);
  const maint = maintenanceDue(equipment);

  const waText = encodeURIComponent(t('ui.wa_equipment', { name: equipment.name }));

  useBackToClose(onClose);
  const { sheetRef, handlers } = useDragToClose(onClose);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose(); };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  return (
    <div className="fixed inset-0 z-[90] flex items-end sm:items-center justify-center sm:px-4" role="dialog" aria-modal="true" aria-labelledby="eq-title">
      <div className="absolute inset-0 bg-gray-950/60 backdrop-blur-sm animate-fade-in" onClick={onClose} />
      <div ref={sheetRef} className="relative w-full max-w-xl bg-white dark:bg-[#2C3449] rounded-t-3xl sm:rounded-3xl shadow-2xl border border-gray-200/80 dark:border-white/[0.07] max-h-[92vh] flex flex-col overflow-hidden animate-slide-up">
        {/* Grab handle: drag down to close (phones) */}
        <div {...handlers} className="sm:hidden absolute top-0 inset-x-0 h-7 z-20 flex justify-center pt-2 touch-none" aria-hidden="true">
          <span className="w-10 h-1 rounded-full bg-white/70 shadow" />
        </div>
        <div className="overflow-y-auto overscroll-contain flex-1">
          <PhotoGallery
            photos={equipment.images && equipment.images.length ? equipment.images : [equipment.imageUrl]}
            alt={name}
            className="aspect-[16/10]"
            overlay={<>
              <div className="absolute inset-x-0 top-0 h-20 bg-gradient-to-b from-black/40 to-transparent pointer-events-none" />
              <div className="absolute top-3 inset-x-3 flex justify-between">
                <button onClick={() => { haptic(); toggle(equipment.id); }} aria-pressed={fav} aria-label={fav ? t('x.remove_fav') : t('x.add_fav')}
                  className="w-10 h-10 rounded-full bg-black/40 backdrop-blur-md text-white flex items-center justify-center">
                  <Icons.Heart size={18} className={fav ? 'fill-rose-500 text-rose-500' : ''} />
                </button>
                <button onClick={onClose} aria-label={t('ui.close')} className="w-10 h-10 rounded-full bg-black/40 backdrop-blur-md text-white flex items-center justify-center">
                  <Icons.X size={18} />
                </button>
              </div>
            </>}
          />

          <div className="p-5 sm:p-6 space-y-5">
            <div>
              <div className="flex items-center gap-3 text-xs text-gray-500 dark:text-gray-400 mb-1.5">
                <span>{typeLabel}</span>
                {equipment.city && <span className="inline-flex items-center gap-1"><Icons.Pin size={13} />{equipment.city}</span>}
                <span className={`badge ${equipment.isAvailable ? 'badge-success' : 'badge-error'}`}>{equipment.isAvailable ? t('catalog.available') : t('catalog.busy')}</span>
              </div>
              <h2 id="eq-title" className="text-xl sm:text-2xl font-semibold leading-snug m-0">{name}</h2>
              <div className="mt-2 flex items-baseline gap-1.5">
                <span className="text-2xl font-bold tabular text-gray-900 dark:text-gray-100">{equipment.pricePerHour.toLocaleString('ru-RU')} ₸</span>
                <span className="text-sm text-gray-500">{t('catalog.per_hour_label')}</span>
              </div>
            </div>

            {equipment.type === EquipmentType.PARTNER && (equipment.partnerName || (isAdmin && (equipment.partnerContract || equipment.partnerContractUntil))) && (() => {
              const expired = !!equipment.partnerContractUntil && new Date(equipment.partnerContractUntil + 'T23:59:59') < new Date();
              return (
                <div className={`flex items-start gap-3 rounded-2xl p-3.5 ${isAdmin && expired ? 'bg-error/10 text-error-dark dark:text-red-300' : 'bg-violet-50 dark:bg-violet-500/10'}`}>
                  <Icons.Briefcase size={16} className="mt-0.5 shrink-0 text-violet-600 dark:text-violet-300" />
                  <div className="min-w-0 text-sm">
                    <div className="font-medium">{equipment.partnerName ? t('partner.owner', { name: equipment.partnerName }) : t('partner.equipment')}</div>
                    {isAdmin && (equipment.partnerContract || equipment.partnerContractUntil) && (
                      <div className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">
                        {t('partner.sublease')}{equipment.partnerContract ? t('partner.by_contract', { n: equipment.partnerContract }) : ''}
                        {equipment.partnerContractUntil ? t('partner.until', { date: new Date(equipment.partnerContractUntil + 'T00:00:00').toLocaleDateString(locale) }) : ''}
                        {expired ? t('partner.expired_inline') : ''}
                      </div>
                    )}
                  </div>
                </div>
              );
            })()}

            <AvailabilityCalendar equipmentId={equipment.id} requests={requests} />

            {desc && (
              <div>
                <h3 className="text-xs font-medium text-gray-500 dark:text-gray-400 mb-1.5 uppercase tracking-wide">{t('x.specs')}</h3>
                <p className="text-sm leading-relaxed text-gray-700 dark:text-gray-300 m-0 whitespace-pre-line">{desc}</p>
              </div>
            )}

            {equipment.aiSummary && (
              <div className="p-3.5 rounded-2xl bg-violet-50 dark:bg-violet-500/10 border border-violet-100 dark:border-violet-500/20">
                <div className="flex items-center gap-1.5 text-xs font-semibold text-violet-700 dark:text-violet-300 mb-1"><Icons.Sparkles size={14} />{t('catalog.ai_advice')}</div>
                <p className="text-xs text-violet-900/80 dark:text-violet-200/80 m-0">{equipment.aiSummary}</p>
              </div>
            )}

            {isAdmin && (
              <>
                <div className="grid grid-cols-3 gap-2">
                  <div className="rounded-2xl bg-gray-50 dark:bg-white/[0.04] p-3">
                    <div className="text-lg font-bold tabular">{history.length}</div>
                    <div className="text-xs text-gray-500">{t('sheet.rentals')}</div>
                  </div>
                  <div className="rounded-2xl bg-gray-50 dark:bg-white/[0.04] p-3">
                    <div className="text-lg font-bold tabular">{totalHours}</div>
                    <div className="text-xs text-gray-500">{t('sheet.hours')}</div>
                  </div>
                  <div className="rounded-2xl bg-gray-50 dark:bg-white/[0.04] p-3">
                    <div className="text-lg font-bold tabular truncate">{totalMoney.toLocaleString('ru-RU')}</div>
                    <div className="text-xs text-gray-500">{t('sheet.revenue')}</div>
                  </div>
                </div>

                <div className={`flex items-center justify-between gap-3 rounded-2xl p-3.5 ${maint.overdue ? 'bg-error/10 text-error-dark dark:text-red-300' : 'bg-gray-50 dark:bg-white/[0.04]'}`}>
                  <span className="flex items-center gap-2 text-sm"><Icons.Wrench size={16} />{maint.overdue ? t('x.maint_overdue') : t('x.maint_last')}</span>
                  <span className="text-sm font-semibold tabular">
                    {equipment.lastMaintenanceDate ? `${new Date(equipment.lastMaintenanceDate).toLocaleDateString(locale)} · ${t('sheet.days', { n: maint.days ?? 0 })}` : '—'}
                  </span>
                </div>

                <div>
                  <h3 className="text-xs font-medium text-gray-500 dark:text-gray-400 mb-2 uppercase tracking-wide">{t('x.history')}</h3>
                  {history.length === 0 ? (
                    <p className="text-sm text-gray-500 m-0">{t('x.no_history')}</p>
                  ) : (
                    <ul className="divide-y divide-gray-100 dark:divide-white/[0.06] -my-1">
                      {history.slice(0, 6).map(r => (
                        <li key={r.id} className="py-2.5 flex items-center justify-between gap-3 text-sm">
                          <div className="min-w-0">
                            <div className="font-medium truncate">{r.userCompany || r.userName}</div>
                            <div className="text-xs text-gray-500">{new Date(r.startDate).toLocaleDateString(locale, { day: 'numeric', month: 'short' })} · {r.rentDetails?.split(' (')[0]}</div>
                          </div>
                          <span className="font-semibold tabular whitespace-nowrap">{r.totalPrice.toLocaleString('ru-RU')} ₸</span>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              </>
            )}
          </div>
        </div>

        <div className="p-4 sm:p-5 border-t border-gray-100 dark:border-white/[0.07] flex gap-3" style={{ paddingBottom: 'max(1rem, env(safe-area-inset-bottom))' }}>
          {isAdmin && onEdit ? (
            <Button variant="secondary" size="lg" className="flex-1" leftIcon={<Icons.Edit size={16} />} onClick={() => onEdit(equipment)}>{t('requests.edit')}</Button>
          ) : (
            <a href={`${SUPPORT_WHATSAPP_URL}?text=${waText}`} target="_blank" rel="noopener noreferrer"
              className="inline-flex items-center justify-center w-12 h-12 shrink-0 rounded-xl bg-[#25D366]/15 text-[#1DA851] dark:text-[#4ADE80]" aria-label={t('x.ask_whatsapp')} title={t('x.ask_whatsapp')}>
              <WhatsAppIcon size={20} />
            </a>
          )}
          <Button variant="primary" size="lg" className="flex-[2]" onClick={() => onRent(equipment)}>
            {equipment.isAvailable ? t('catalog.rent_btn') : t('catalog.book_btn')}
          </Button>
        </div>
      </div>
    </div>
  );
};
