import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Equipment } from '../types';
import { Icons } from './Icons';
import { getLocalizedNavItems, pageTitle } from './navItems';
import { useBackToClose } from '../lib/mobile';
import { useLanguage } from '../context/LanguageContext';

interface Item {
  id: string;
  label: string;
  hint?: string;
  icon: keyof typeof Icons;
  image?: string;
  run: () => void;
}

interface Props {
  isAdmin: boolean;
  equipment: Equipment[];
  onClose: () => void;
  onNavigate: (view: string) => void;
  onOpenEquipment: (eq: Equipment) => void;
  onPrimaryAction: () => void;
}

const norm = (s: string) => s.toLowerCase().replace(/ё/g, 'е');

/** ⌘K / search button: one place to jump to any screen, machine or action. */
export const CommandPalette: React.FC<Props> = ({ isAdmin, equipment, onClose, onNavigate, onOpenEquipment, onPrimaryAction }) => {
  const { t, language } = useLanguage();
  const [q, setQ] = useState('');
  const [idx, setIdx] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);
  const listRef = useRef<HTMLDivElement>(null);
  useBackToClose(onClose);

  useEffect(() => { setTimeout(() => inputRef.current?.focus(), 30); }, []);

  const sections = useMemo(() => {
    const go = (v: string) => () => { onClose(); onNavigate(v); };
    const pages: Item[] = [
      ...getLocalizedNavItems(isAdmin, language).map(n => ({ id: 'p-' + n.id, label: n.id === 'admin_equipment' ? pageTitle(n.id, language) || n.label : n.label, icon: n.icon, run: go(n.id) })),
      { id: 'p-notifications', label: t('page.notifications'), icon: 'Bell', run: go('notifications') },
      { id: 'p-calendar', label: t('page.calendar'), icon: 'Calendar', run: go('calendar') },
      { id: 'p-settings', label: t('page.settings'), icon: 'Settings', run: go('settings') },
      { id: 'p-support', label: t('palette.support'), icon: 'Help', run: go('support') },
    ];
    const actions: Item[] = [
      isAdmin
        ? { id: 'a-add', label: t('ui.add_equipment'), icon: 'Plus', run: () => { onClose(); onPrimaryAction(); } }
        : { id: 'a-rent', label: t('palette.new_rent'), hint: t('palette.open_catalog'), icon: 'Plus', run: () => { onClose(); onPrimaryAction(); } },
    ];
    const nq = norm(q.trim());
    const match = (s: string) => !nq || norm(s).includes(nq);
    const machines: Item[] = equipment
      .filter(e => nq && (match(e.name) || match(e.city || '') || match(e.description || '')))
      .slice(0, 8)
      .map(e => ({ id: 'e-' + e.id, label: e.name, hint: [e.city, `${e.pricePerHour?.toLocaleString('ru-RU')} ${t('ui.per_hour')}`].filter(Boolean).join(' · '), icon: 'Truck' as const, image: e.imageUrl, run: () => { onClose(); onOpenEquipment(e); } }));
    return [
      { title: t('palette.machines'), items: machines },
      { title: t('palette.actions'), items: actions.filter(a => match(a.label)) },
      { title: t('palette.pages'), items: pages.filter(p => match(p.label)) },
    ].filter(s => s.items.length);
  }, [q, equipment, isAdmin]);

  const flat = sections.flatMap(s => s.items);
  useEffect(() => { setIdx(0); }, [q]);
  useEffect(() => {
    listRef.current?.querySelector(`[data-idx="${idx}"]`)?.scrollIntoView({ block: 'nearest' });
  }, [idx]);

  const onKey = (e: React.KeyboardEvent) => {
    if (e.key === 'ArrowDown') { e.preventDefault(); setIdx(i => Math.min(flat.length - 1, i + 1)); }
    else if (e.key === 'ArrowUp') { e.preventDefault(); setIdx(i => Math.max(0, i - 1)); }
    else if (e.key === 'Enter') { e.preventDefault(); flat[idx]?.run(); }
    else if (e.key === 'Escape') { onClose(); }
  };

  let n = -1;
  return (
    <div className="fixed inset-0 z-[80] flex items-start justify-center sm:pt-[12vh] sm:px-4" role="dialog" aria-modal="true" aria-label={t('ui.search')}>
      <div className="absolute inset-0 bg-gray-900/30 backdrop-blur-[2px] animate-fade-in" onClick={onClose} />
      <div className="relative w-full sm:max-w-xl h-full sm:h-auto sm:max-h-[70vh] flex flex-col bg-white sm:rounded-3xl shadow-raised border border-gray-200 overflow-hidden animate-fade-in" style={{ paddingTop: 'env(safe-area-inset-top)' }}>
        <div className="flex items-center gap-2 px-4 h-14 border-b border-gray-100 shrink-0">
          <Icons.Search size={19} className="text-gray-400 shrink-0" />
          <input
            ref={inputRef}
            value={q}
            onChange={e => setQ(e.target.value)}
            onKeyDown={onKey}
            placeholder={t('palette.placeholder')}
            className="flex-1 min-w-0 h-full bg-transparent !outline-none !ring-0 !border-0 !shadow-none text-[16px] text-gray-900 placeholder:text-gray-400"
            aria-label={t('palette.what')}
            enterKeyHint="go"
          />
          <button onClick={onClose} className="h-8 px-3 rounded-full text-sm font-medium text-gray-600 bg-gray-100 hover:bg-gray-200">
            <span className="sm:hidden">{t('ui.cancel')}</span><span className="hidden sm:inline">Esc</span>
          </button>
        </div>
        <div ref={listRef} className="flex-1 overflow-y-auto p-2 overscroll-contain">
          {sections.length === 0 && (
            <div className="py-14 text-center text-sm text-gray-500">{t('palette.nothing', { q })}</div>
          )}
          {sections.map(s => (
            <div key={s.title} className="mb-1">
              <p className="px-3 pt-2 pb-1 text-[11px] font-semibold uppercase tracking-wide text-gray-400">{s.title}</p>
              {s.items.map(it => {
                n += 1;
                const i = n;
                const Icon = Icons[it.icon];
                return (
                  <button
                    key={it.id}
                    data-idx={i}
                    onMouseMove={() => setIdx(i)}
                    onClick={it.run}
                    className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-2xl text-left transition-colors ${idx === i ? 'bg-gray-100' : ''}`}
                  >
                    {it.image ? (
                      <img src={it.image} alt="" className="w-10 h-10 rounded-xl object-cover bg-gray-100 shrink-0" />
                    ) : (
                      <span className="w-10 h-10 rounded-xl bg-gray-100 text-gray-600 flex items-center justify-center shrink-0"><Icon size={19} /></span>
                    )}
                    <span className="min-w-0 flex-1">
                      <span className="block text-[15px] font-medium text-gray-900 truncate">{it.label}</span>
                      {it.hint && <span className="block text-xs text-gray-500 truncate">{it.hint}</span>}
                    </span>
                    {idx === i && <Icons.ChevronRight size={16} className="text-gray-400 hidden sm:block" />}
                  </button>
                );
              })}
            </div>
          ))}
        </div>
        <div className="hidden sm:flex items-center gap-4 px-4 h-10 border-t border-gray-100 text-[11px] text-gray-400 shrink-0">
          <span>{t('palette.k_select')}</span><span>{t('palette.k_open')}</span><span>{t('palette.k_close')}</span>
        </div>
      </div>
    </div>
  );
};
