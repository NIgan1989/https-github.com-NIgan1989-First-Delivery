import React from 'react';
import { Icons, WhatsAppIcon } from '../components/Icons';
import { SUPPORT_PHONE_DISPLAY, SUPPORT_PHONE_TEL, SUPPORT_WHATSAPP_URL } from '../components/navItems';
import { useLanguage } from '../context/LanguageContext';

const FAQ = [1, 2, 3, 4, 5, 6].map(i => ({ q: `support.q${i}`, a: `support.a${i}` }));

export const SupportView: React.FC = () => {
  const { t } = useLanguage();
  return (
  <div className="max-w-2xl mx-auto">
    <header className="page-header !mb-4">
      <div>
        <h1 className="page-title">{t('page.support')}</h1>
        <p className="page-subtitle">{t('support.subtitle')}</p>
      </div>
    </header>

    <div className="grid grid-cols-2 gap-3">
      <a href={SUPPORT_WHATSAPP_URL} target="_blank" rel="noopener noreferrer" className="card-interactive p-4 flex flex-col gap-3">
        <span className="w-11 h-11 rounded-2xl bg-emerald-50 text-emerald-600 flex items-center justify-center"><WhatsAppIcon size={22} /></span>
        <span><span className="block text-[15px] font-semibold text-gray-900">WhatsApp</span><span className="block text-xs text-gray-500">{t('support.fastest')}</span></span>
      </a>
      <a href={SUPPORT_PHONE_TEL} className="card-interactive p-4 flex flex-col gap-3">
        <span className="w-11 h-11 rounded-2xl bg-sky-50 text-sky-600 flex items-center justify-center"><Icons.Phone size={21} /></span>
        <span><span className="block text-[15px] font-semibold text-gray-900">{t('support.call')}</span><span className="block text-xs text-gray-500 tabular">{SUPPORT_PHONE_DISPLAY}</span></span>
      </a>
    </div>

    <h2 className="text-[13px] font-semibold uppercase tracking-wide text-gray-400 mb-2 px-1 mt-6">{t('support.faq')}</h2>
    <div className="card overflow-hidden divide-y divide-gray-100">
      {FAQ.map(f => (
        <details key={f.q} className="group">
          <summary className="list-none cursor-pointer h-auto min-h-[52px] px-4 py-3 flex items-center justify-between gap-3 text-[15px] font-medium text-gray-900 [&::-webkit-details-marker]:hidden">
            {t(f.q)}
            <Icons.ChevronDown size={18} className="text-gray-400 shrink-0 transition-transform group-open:rotate-180" />
          </summary>
          <p className="px-4 pb-4 -mt-1 text-sm text-gray-600 leading-relaxed m-0">{t(f.a)}</p>
        </details>
      ))}
    </div>
  </div>
  );
};
