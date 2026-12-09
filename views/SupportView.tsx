import React from 'react';
import { Icons, WhatsAppIcon } from '../components/Icons';
import { SUPPORT_PHONE_DISPLAY, SUPPORT_PHONE_TEL, SUPPORT_WHATSAPP_URL } from '../components/navItems';

const FAQ = [
  { q: 'Как арендовать технику?', a: 'Откройте каталог, нажмите на технику, выберите дату и время и отправьте заявку. Менеджер подтвердит её, статус появится в «Аренды» и в уведомлениях.' },
  { q: 'Сколько ждать подтверждения?', a: 'Обычно до часа в рабочее время. Если срочно, напишите менеджеру в WhatsApp.' },
  { q: 'Можно изменить или отменить заявку?', a: 'Пока заявка на рассмотрении, её можно изменить в разделе «Аренды». Для отмены одобренной заявки свяжитесь с менеджером.' },
  { q: 'Как считается стоимость?', a: 'По часам: цена за час × длительность. Итог виден в окне бронирования до отправки.' },
  { q: 'Где посмотреть занятость техники?', a: 'В карточке техники есть полоса занятости на 14 дней, а в «Календаре» — все ваши аренды.' },
  { q: 'Как установить приложение на телефон?', a: 'Настройки → «Установить приложение». На iPhone: «Поделиться» → «На экран Домой».' },
];

export const SupportView: React.FC = () => (
  <div className="max-w-2xl mx-auto">
    <header className="page-header !mb-4">
      <div>
        <h1 className="page-title">Помощь</h1>
        <p className="page-subtitle">Ответим в WhatsApp или по телефону</p>
      </div>
    </header>

    <div className="grid grid-cols-2 gap-3">
      <a href={SUPPORT_WHATSAPP_URL} target="_blank" rel="noopener noreferrer" className="card-interactive p-4 flex flex-col gap-3">
        <span className="w-11 h-11 rounded-2xl bg-emerald-50 text-emerald-600 flex items-center justify-center"><WhatsAppIcon size={22} /></span>
        <span><span className="block text-[15px] font-semibold text-gray-900">WhatsApp</span><span className="block text-xs text-gray-500">Быстрее всего</span></span>
      </a>
      <a href={SUPPORT_PHONE_TEL} className="card-interactive p-4 flex flex-col gap-3">
        <span className="w-11 h-11 rounded-2xl bg-sky-50 text-sky-600 flex items-center justify-center"><Icons.Phone size={21} /></span>
        <span><span className="block text-[15px] font-semibold text-gray-900">Позвонить</span><span className="block text-xs text-gray-500 tabular">{SUPPORT_PHONE_DISPLAY}</span></span>
      </a>
    </div>

    <h2 className="text-[13px] font-semibold uppercase tracking-wide text-gray-400 mb-2 px-1 mt-6">Частые вопросы</h2>
    <div className="card overflow-hidden divide-y divide-gray-100">
      {FAQ.map(f => (
        <details key={f.q} className="group">
          <summary className="list-none cursor-pointer h-auto min-h-[52px] px-4 py-3 flex items-center justify-between gap-3 text-[15px] font-medium text-gray-900 [&::-webkit-details-marker]:hidden">
            {f.q}
            <Icons.ChevronDown size={18} className="text-gray-400 shrink-0 transition-transform group-open:rotate-180" />
          </summary>
          <p className="px-4 pb-4 -mt-1 text-sm text-gray-600 leading-relaxed m-0">{f.a}</p>
        </details>
      ))}
    </div>
  </div>
);
