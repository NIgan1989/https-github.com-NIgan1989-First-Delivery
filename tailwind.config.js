/** @type {import('tailwindcss').Config} */

// First Delivery design tokens.
// Neutral scale is a soft graphite (zinc-like), shared by `gray` and `brand.dark`, so every
// screen uses one consistent set of greys in light and dark mode.
const neutral = {
  50: '#F7F7F8',
  100: '#EFEFF1',
  200: '#E3E3E7',
  300: '#CDCDD3',
  400: '#A0A0A9',
  500: '#74747E',
  600: '#55555E',
  700: '#45464D',
  800: '#2E2F34',
  900: '#232428',
  950: '#1B1C1F',
};

export default {
  content: [
    "./index.html",
    "./components/**/*.{js,ts,jsx,tsx}",
    "./views/**/*.{js,ts,jsx,tsx}",
    "./services/**/*.{js,ts,jsx,tsx}",
    "./lib/**/*.{js,ts,jsx,tsx}",
    "./*.{js,ts,jsx,tsx}"
  ],
  // Hover styles only on devices with a real pointer: no "stuck" hover after a tap on phones
  future: { hoverOnlyWhenSupported: true },
  // Dark theme removed (Dec 2026): dark: utilities stay in markup but never match.
  darkMode: ['class', '.fd-dark-disabled'],
  theme: {
    extend: {
      fontFamily: {
        sans: ['Inter', 'system-ui', '-apple-system', 'Segoe UI', 'Roboto', 'sans-serif'],
        display: ['Inter', 'system-ui', '-apple-system', 'Segoe UI', 'Roboto', 'sans-serif'],
      },
      fontSize: {
        'xs':   ['0.75rem', { lineHeight: '1rem' }],        // 12
        'sm':   ['0.875rem', { lineHeight: '1.25rem' }],    // 14
        'base': ['1rem', { lineHeight: '1.5rem' }],         // 16
        'lg':   ['1.125rem', { lineHeight: '1.625rem' }],   // 18
        'xl':   ['1.25rem', { lineHeight: '1.75rem', letterSpacing: '-0.01em' }],
        '2xl':  ['1.5rem', { lineHeight: '2rem', letterSpacing: '-0.015em' }],
        '3xl':  ['clamp(1.625rem, 1.4rem + 0.8vw, 2rem)', { lineHeight: '1.2', letterSpacing: '-0.02em' }],
        '4xl':  ['clamp(1.875rem, 1.6rem + 1.2vw, 2.5rem)', { lineHeight: '1.15', letterSpacing: '-0.025em' }],
        '5xl':  ['clamp(2.25rem, 1.9rem + 1.6vw, 3.25rem)', { lineHeight: '1.1', letterSpacing: '-0.03em' }],
        '6xl':  ['clamp(2.75rem, 2.2rem + 2.4vw, 4rem)', { lineHeight: '1.05', letterSpacing: '-0.035em' }],
      },
      spacing: {
        'safe': 'env(safe-area-inset-bottom)',
        '18': '4.5rem',
        '13': '3.25rem',
      },
      borderRadius: {
        'lg': '0.5rem',    // 8
        'xl': '0.75rem',   // 12
        '2xl': '1rem',     // 16
        '3xl': '1.25rem',  // 20
      },
      colors: {
        gray: neutral,
        // Accent text: dark amber on light backgrounds (AA contrast),
        // brand yellow on dark backgrounds. Driven by CSS variables in style.css.
        accent: {
          DEFAULT: 'rgb(var(--fd-accent-text) / <alpha-value>)',
        },
        surface: {
          DEFAULT: 'rgb(var(--fd-surface) / <alpha-value>)',
          muted: 'rgb(var(--fd-surface-muted) / <alpha-value>)',
          canvas: 'rgb(var(--fd-canvas) / <alpha-value>)',
        },
        brand: {
          yellow: {
            DEFAULT: '#FFCC00',
            50: '#FFFBEA',
            100: '#FFF3C4',
            200: '#FFE88A',
            300: '#FFDB4D',
            400: '#FFD21F',
            500: '#FFCC00', // Primary brand yellow
            600: '#E0B000',
            700: '#B38900',
            800: '#8A6900',
            900: '#5C4600',
            'text': '#946F00',
          },
          dark: { DEFAULT: neutral[900], ...neutral },
          light: neutral[50],
        },
        success: {
          light: '#DCFCE7',
          DEFAULT: '#16A34A',
          dark: '#15803D'
        },
        error: {
          light: '#FEE2E2',
          DEFAULT: '#DC2626',
          dark: '#B91C1C'
        },
        warning: {
          light: '#FEF3C7',
          DEFAULT: '#D97706',
          dark: '#B45309'
        },
      },
      boxShadow: {
        'soft': '0 1px 2px 0 rgb(16 24 40 / 0.04), 0 1px 3px 0 rgb(16 24 40 / 0.06)',
        'card': '0 1px 2px 0 rgb(16 24 40 / 0.05)',
        'raised': '0 12px 32px -12px rgb(16 24 40 / 0.18)',
        'glow': '0 6px 20px -6px rgba(255, 204, 0, 0.55)',
        'glass': '0 8px 32px 0 rgba(0, 0, 0, 0.25)',
        'inner-light': 'inset 0 1px 0 0 rgba(255, 255, 255, 0.06)',
        'focus': '0 0 0 4px rgba(255, 204, 0, 0.35)',
      },
      animation: {
        'fade-in': 'fadeIn 0.4s ease-out forwards',
        'slide-up': 'slideUpFade 0.45s cubic-bezier(0.16, 1, 0.3, 1) forwards',
        'scale-in': 'scaleIn 0.3s cubic-bezier(0.16, 1, 0.3, 1) forwards',
        'slide-in-right': 'slideInRight 0.35s cubic-bezier(0.16, 1, 0.3, 1) forwards',
        'shake': 'shake 0.4s ease-in-out',
      },
      keyframes: {
        fadeIn: { '0%': { opacity: '0' }, '100%': { opacity: '1' } },
        slideUpFade: {
          '0%': { opacity: '0', transform: 'translateY(12px)' },
          '100%': { opacity: '1', transform: 'translateY(0)' },
        },
        scaleIn: {
          '0%': { opacity: '0', transform: 'scale(0.96)' },
          '100%': { opacity: '1', transform: 'scale(1)' },
        },
        slideInRight: {
          '0%': { opacity: '0', transform: 'translateX(16px)' },
          '100%': { opacity: '1', transform: 'translateX(0)' },
        },
        shake: {
          '0%, 100%': { transform: 'translateX(0)' },
          '25%': { transform: 'translateX(-4px)' },
          '75%': { transform: 'translateX(4px)' },
        },
      }
    },
  },
  plugins: [],
}
