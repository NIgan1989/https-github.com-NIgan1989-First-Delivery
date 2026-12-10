import React, { useState } from 'react';
import { Icons } from './Icons';
import { useLanguage } from '../context/LanguageContext';
import { GROUP_COMPANIES, findGroupCompany } from '../lib/companyGroup';

interface Props {
  id: string;
  value: string;
  onChange: (v: string) => void;
  email?: string;
  label?: string;
  required?: boolean;
}

const OTHER = '__other';

/**
 * «Компания»: pick one of the group companies, or «Другая компания» and type
 * any name. Group companies → «Сотрудник группы компаний», anything else → partner.
 */
export const CompanyPicker: React.FC<Props> = ({ id, value, onChange, email, label, required }) => {
  const { t } = useLanguage();
  const listed = GROUP_COMPANIES.some(c => c.name === value);
  const [other, setOther] = useState(!!value && !listed);
  const selected = listed && !other ? value : other ? OTHER : '';
  const group = findGroupCompany({ email, companyName: value });

  return (
    <div className="w-full">
      <label htmlFor={id} className="label">{label || t('profile.company')}</label>
      <div className="relative">
        <select
          id={id}
          required={required}
          className="field appearance-none pr-9 cursor-pointer"
          value={selected}
          onChange={e => {
            const v = e.target.value;
            if (v === OTHER) { setOther(true); if (listed) onChange(''); }
            else { setOther(false); onChange(v); }
          }}
        >
          <option value="" disabled>{t('company.choose')}</option>
          <optgroup label={t('company.group')}>
            {GROUP_COMPANIES.map(c => <option key={c.name} value={c.name}>{c.name}</option>)}
          </optgroup>
          <option value={OTHER}>{t('company.other')}</option>
        </select>
        <Icons.ChevronDown size={16} className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 pointer-events-none" />
      </div>
      {other && (
        <input
          id={`${id}-other`}
          aria-label={t('company.other_name')}
          className="field mt-2"
          type="text"
          required={required}
          autoComplete="organization"
          placeholder={t('login.company_ph')}
          value={value}
          onChange={e => onChange(e.target.value)}
          autoFocus={!value}
        />
      )}
      {group ? (
        <p className="mt-1.5 text-xs text-success flex items-center gap-1"><Icons.CheckCircle size={12} />{t('company.hint_group', { name: group.company.name })}</p>
      ) : (selected || value) ? (
        <p className="mt-1.5 text-xs text-gray-500">{t('company.hint_partner')}</p>
      ) : null}
    </div>
  );
};
