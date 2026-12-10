import React, { useId } from 'react';
import { useLanguage } from '../context/LanguageContext';

/**
 * First Delivery corporate mark (Dec 2026).
 * A cobalt tile with a white geometric "F" whose middle arm is a mint forward arrow:
 * the first letter of the brand and the idea of delivery in one shape.
 * `animated` plays the intro (letter builds, arrow shoots in); on hover the arrow nudges forward.
 */
export const LogoMark: React.FC<{ size?: number; className?: string; title?: string; animated?: boolean }> = ({
  size = 40,
  className = '',
  title = 'First Delivery',
  animated = false,
}) => {
  const id = useId().replace(/:/g, '');
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 64 64"
      className={`fd-logo shrink-0 ${animated ? 'fd-logo-intro' : ''} ${className}`}
      role="img"
      aria-label={title}
    >
      <defs>
        <linearGradient id={`g${id}`} x1="0" y1="0" x2="64" y2="64" gradientUnits="userSpaceOnUse">
          <stop offset="0" stopColor="#4D74FF" />
          <stop offset="1" stopColor="#1A37B8" />
        </linearGradient>
        <linearGradient id={`s${id}`} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#fff" stopOpacity="0" />
          <stop offset="0.5" stopColor="#fff" stopOpacity="0.35" />
          <stop offset="1" stopColor="#fff" stopOpacity="0" />
        </linearGradient>
        <clipPath id={`c${id}`}><rect width="64" height="64" rx="16" /></clipPath>
      </defs>
      <rect width="64" height="64" rx="16" fill={`url(#g${id})`} />
      <g clipPath={`url(#c${id})`}><rect className="fd-logo-shine" x="-40" y="0" width="28" height="64" fill={`url(#s${id})`} transform="skewX(-20)" /></g>
      <g fill="#FFFFFF">
        <rect className="fd-logo-stem" x="14" y="13" width="11" height="38" rx="2.5" />
        <rect className="fd-logo-top" x="14" y="13" width="36" height="10" rx="2.5" />
      </g>
      <g className="fd-logo-arrow" fill="#5EEAD4">
        <rect x="22" y="32" width="16" height="9" rx="1" />
        <path d="M37 25.5 51.5 36.5 37 47.5Z" stroke="#5EEAD4" strokeWidth="3" strokeLinejoin="round" />
      </g>
    </svg>
  );
};

interface LogoProps {
  size?: number;
  showTagline?: boolean;
  tagline?: string;
  /** Force light text (for dark backgrounds regardless of theme). */
  inverted?: boolean;
  animated?: boolean;
  className?: string;
}

export const Logo: React.FC<LogoProps> = ({ size = 40, showTagline = false, tagline, inverted = false, animated = false, className = '' }) => (
  <div className={`group flex items-center gap-3 select-none ${className}`}>
    <LogoMark size={size} animated={animated} />
    <div className="leading-none">
      <div
        className={`font-extrabold tracking-[-0.03em] ${inverted ? 'text-white' : 'text-gray-900 dark:text-gray-100'}`}
        style={{ fontSize: Math.round(size * 0.45) }}
      >
        First<span className="font-medium"> Delivery</span>
      </div>
      {showTagline && (
        <div
          className={`mt-1 text-[11px] font-medium ${inverted ? 'text-white/55' : 'text-gray-500 dark:text-gray-400'}`}
        >
          {tagline || <DefaultTagline />}
        </div>
      )}
    </div>
  </div>
);

const DefaultTagline: React.FC = () => {
  const { t } = useLanguage();
  return <>{t('ui.tagline')}</>;
};
