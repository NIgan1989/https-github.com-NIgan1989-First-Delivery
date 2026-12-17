/** @type {import('tailwindcss').Config} */

// First Delivery design tokens.
// Neutral scale is a cool slate (slightly blue, matches the cobalt brand), shared by `gray` and `brand.dark`, so every
// screen uses one consistent set of greys in light and dark mode.
const neutral = {
  50: '#F6F7FA',
  100: '#EEF0F4',
  200: '#E2E5EC',
  300: '#CBD0DB',
  400: '#9AA2B3',
  500: '#5A6378',   // a bit darker than before: secondary text sits on translucent glass
  600: '#4F586B',
  700: '#3D4557',
  800: '#2A3142',
  900: '#1C2232',
  950: '#141927',
}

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
  darkMode: 'class',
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
        // Accent text: brand blue, deeper on light backgrounds and lighter on dark ones. Driven by CSS variables in style.css.
        accent: {
          DEFAULT: 'rgb(var(--fd-accent-text) / <alpha-value>)',
        },
        surface: {
          DEFAULT: 'rgb(var(--fd-surface) / <alpha-value>)',
          muted: 'rgb(var(--fd-surface-muted) / <alpha-value>)',
          canvas: 'rgb(var(--fd-canvas) / <alpha-value>)',
        },
        brand: {
          // Cobalt blue (Dec 2026 rebrand, replaces yellow)
          DEFAULT: '#2E5BFF',
          50: '#EEF3FF',
          100: '#DCE6FF',
          200: '#BACCFF',
          300: '#8EA9FF',
          400: '#5F82FF',
          500: '#2E5BFF',
          600: '#1F45E6',
          700: '#1A37B8',
          800: '#1A3191',
          900: '#1A2C70',
          mint: '#5EEAD4',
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
        'glow': '0 6px 20px -6px rgba(46, 91, 255, 0.55)',
        'glass': '0 8px 32px 0 rgba(0, 0, 0, 0.25)',
        'inner-light': 'inset 0 1px 0 0 rgba(255, 255, 255, 0.06)',
        'focus': '0 0 0 4px rgba(46, 91, 255, 0.30)',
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
