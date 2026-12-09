import React from 'react';

/**
 * First Delivery corporate mark.
 * A yellow tile with a geometric "F" whose middle arm is a forward arrow:
 * the first letter of the brand and the idea of delivery in one shape.
 */
export const LogoMark: React.FC<{ size?: number; className?: string; title?: string }> = ({
  size = 40,
  className = '',
  title = 'First Delivery',
}) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 64 64"
    className={`shrink-0 ${className}`}
    role="img"
    aria-label={title}
  >
    <rect width="64" height="64" rx="16" fill="#FFCC00" />
    <g fill="#12161E">
      <rect x="14" y="13" width="11" height="38" rx="2.5" />
      <rect x="14" y="13" width="36" height="10" rx="2.5" />
      <rect x="22" y="32" width="16" height="9" rx="1" />
      <path d="M37 25.5 51.5 36.5 37 47.5Z" stroke="#12161E" strokeWidth="3" strokeLinejoin="round" />
    </g>
  </svg>
);

interface LogoProps {
  size?: number;
  showTagline?: boolean;
  tagline?: string;
  /** Force light text (for dark backgrounds regardless of theme). */
  inverted?: boolean;
  className?: string;
}

export const Logo: React.FC<LogoProps> = ({ size = 40, showTagline = false, tagline, inverted = false, className = '' }) => (
  <div className={`flex items-center gap-3 select-none ${className}`}>
    <LogoMark size={size} />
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
          {tagline || 'Аренда спецтехники'}
        </div>
      )}
    </div>
  </div>
);
