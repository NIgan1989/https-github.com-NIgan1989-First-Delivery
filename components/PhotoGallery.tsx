import React, { useEffect, useRef, useState } from 'react';
import ReactDOM from 'react-dom';
import { Icons } from './Icons';
import { useBackToClose } from '../lib/mobile';
import { useLanguage } from '../context/LanguageContext';

interface Props {
  photos: string[];
  alt: string;
  className?: string;
  /** Rendered above the photos (e.g. favorite/close buttons) */
  overlay?: React.ReactNode;
}

/** Swipeable photo strip (scroll-snap) with dots and counter; tap opens full screen */
export const PhotoGallery: React.FC<Props> = ({ photos, alt, className = '', overlay }) => {
  const { t } = useLanguage();
  const list = photos.length ? photos : [''];
  const ref = useRef<HTMLDivElement>(null);
  const [index, setIndex] = useState(0);
  const [full, setFull] = useState<number | null>(null);

  const onScroll = () => {
    const el = ref.current; if (!el) return;
    setIndex(Math.round(el.scrollLeft / el.clientWidth));
  };
  const go = (i: number) => ref.current?.scrollTo({ left: i * (ref.current?.clientWidth || 0), behavior: 'smooth' });

  return (
    <div className={`relative bg-gray-100 dark:bg-surface-muted ${className}`}>
      <div ref={ref} onScroll={onScroll} className="flex w-full h-full overflow-x-auto snap-x snap-mandatory no-scrollbar overscroll-x-contain" aria-roledescription={t('gallery.carousel')}>
        {list.map((src, i) => (
          <button key={i} type="button" onClick={() => src && setFull(i)} className="w-full h-full shrink-0 snap-center" aria-label={t('gallery.photo_of', { alt, i: i + 1, n: list.length })}>
            {src && <img src={src} alt="" loading={i === 0 ? 'eager' : 'lazy'} decoding="async" draggable={false} className="w-full h-full object-cover text-transparent select-none" />}
          </button>
        ))}
      </div>
      {overlay}
      {list.length > 1 && (
        <>
          <div className="absolute bottom-3 inset-x-0 flex justify-center gap-1.5 pointer-events-none">
            {list.map((_, i) => <span key={i} className={`h-1.5 rounded-full transition-all ${i === index ? 'w-4 bg-white' : 'w-1.5 bg-white/55'}`} />)}
          </div>
          <span className="absolute bottom-2.5 right-3 text-[11px] font-medium text-white bg-black/45 backdrop-blur-sm rounded-full px-2 py-0.5 tabular">{index + 1}/{list.length}</span>
          <button type="button" onClick={() => go(Math.max(0, index - 1))} aria-label={t('gallery.prev')} className={`hidden sm:flex absolute left-3 top-1/2 -translate-y-1/2 w-9 h-9 rounded-full bg-black/40 text-white items-center justify-center backdrop-blur-sm ${index === 0 ? 'opacity-0 pointer-events-none' : ''}`}><Icons.ChevronLeft size={18} /></button>
          <button type="button" onClick={() => go(Math.min(list.length - 1, index + 1))} aria-label={t('gallery.next')} className={`hidden sm:flex absolute right-3 top-1/2 -translate-y-1/2 w-9 h-9 rounded-full bg-black/40 text-white items-center justify-center backdrop-blur-sm ${index === list.length - 1 ? 'opacity-0 pointer-events-none' : ''}`}><Icons.ChevronRight size={18} /></button>
        </>
      )}
      {full !== null && <FullScreen photos={list} start={full} alt={alt} onClose={() => setFull(null)} />}
    </div>
  );
};

const FullScreen: React.FC<{ photos: string[]; start: number; alt: string; onClose: () => void }> = ({ photos, start, alt, onClose }) => {
  const { t } = useLanguage();
  const ref = useRef<HTMLDivElement>(null);
  const [index, setIndex] = useState(start);
  useBackToClose(onClose);
  useEffect(() => {
    if (ref.current) ref.current.scrollLeft = start * ref.current.clientWidth;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') { e.stopPropagation(); onClose(); }
      if (e.key === 'ArrowRight') ref.current?.scrollBy({ left: ref.current.clientWidth, behavior: 'smooth' });
      if (e.key === 'ArrowLeft') ref.current?.scrollBy({ left: -(ref.current?.clientWidth || 0), behavior: 'smooth' });
    };
    window.addEventListener('keydown', onKey, true);
    return () => window.removeEventListener('keydown', onKey, true);
  }, []);
  return ReactDOM.createPortal(
    <div className="fixed inset-0 z-[200] bg-black flex flex-col animate-fade-in" role="dialog" aria-modal="true" aria-label={alt}>
      <div className="flex items-center justify-between px-4 text-white/80 text-sm tabular" style={{ paddingTop: 'max(0.75rem, env(safe-area-inset-top))', height: 'calc(3.5rem + env(safe-area-inset-top))' }}>
        <span>{index + 1} / {photos.length}</span>
        <button onClick={onClose} aria-label={t('ui.close')} className="w-10 h-10 rounded-full bg-white/10 flex items-center justify-center text-white"><Icons.X size={20} /></button>
      </div>
      <div ref={ref} onScroll={() => ref.current && setIndex(Math.round(ref.current.scrollLeft / ref.current.clientWidth))}
        className="flex-1 flex overflow-x-auto snap-x snap-mandatory no-scrollbar">
        {photos.map((src, i) => (
          <div key={i} className="w-full h-full shrink-0 snap-center flex items-center justify-center p-2">
            <img src={src} alt="" className="max-w-full max-h-full object-contain select-none" draggable={false} />
          </div>
        ))}
      </div>
      <div style={{ height: 'max(1rem, env(safe-area-inset-bottom))' }} />
    </div>,
    document.body
  );
};
