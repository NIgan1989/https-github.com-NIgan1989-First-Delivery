/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./components/**/*.{js,ts,jsx,tsx}",
    "./views/**/*.{js,ts,jsx,tsx}",
    "./services/**/*.{js,ts,jsx,tsx}",
    "./*.{js,ts,jsx,tsx}"
  ],
  darkMode: 'class',
  theme: {
    extend: {
      fontFamily: {
        sans: ['Inter', 'system-ui', 'sans-serif'],
        display: ['Sora', 'system-ui', 'sans-serif'],
      },
      fontSize: {
        // Standard Scale (Optimized for Readability)
        'xs':   ['0.75rem', { lineHeight: '1rem', letterSpacing: '0.01em' }],   // 12px
        'sm':   ['0.875rem', { lineHeight: '1.35rem', letterSpacing: '0.01em' }], // 14px
        'base': ['1rem', { lineHeight: '1.6', letterSpacing: '0.01em' }],     // 16px - Body (Improved Leading)
        'lg':   ['1.125rem', { lineHeight: '1.75rem', letterSpacing: '0.01em' }], // 18px
        'xl':   ['1.25rem', { lineHeight: '1.8rem', letterSpacing: '0' }],  // 20px
        '2xl':  ['1.5rem', { lineHeight: '2rem', letterSpacing: '-0.01em' }],      // 24px
        
        // Fluid Headings with clamp() (Optimized for Mobile/Desktop)
        '3xl':  ['clamp(1.75rem, 1.5rem + 1vw, 2.25rem)', { lineHeight: '1.2', letterSpacing: '-0.02em' }], // h3
        '4xl':  ['clamp(2.25rem, 1.8rem + 1.5vw, 3rem)', { lineHeight: '1.15', letterSpacing: '-0.03em' }],  // h2
        '5xl':  ['clamp(2.75rem, 2.2rem + 2vw, 4rem)', { lineHeight: '1.1', letterSpacing: '-0.03em' }],     // h1
        '6xl':  ['clamp(3.5rem, 2.8rem + 3vw, 5rem)', { lineHeight: '1', letterSpacing: '-0.04em' }],       // Display
      },
      container: {
        center: true,
        padding: {
          DEFAULT: '1rem',
          sm: '2rem',
          lg: '4rem',
          xl: '5rem',
        },
      },
      spacing: {
        'safe': 'env(safe-area-inset-bottom)',
        '18': '4.5rem', 
        '13': '3.25rem',
      },
      borderRadius: {
        'lg': '0.5rem',    // 8px
        'xl': '0.75rem',   // 12px
        '2xl': '1rem',     // 16px - Reduced from 1.5rem for cleaner look
        '3xl': '1.5rem',   // 24px
      },
      colors: {
        brand: {
          // Extended Yellow Scale
          yellow: {
            DEFAULT: '#FFD600', // Primary
            50: '#FFFDE7',
            100: '#FFF9C4',
            200: '#FFF59D',
            300: '#FFF176',
            400: '#FFEE58',
            500: '#FFD600', // Main
            600: '#FBC02D',
            700: '#F9A825',
            800: '#F57F17',
            900: '#E65100', // Adjusted for better contrast if needed
            'text': '#9A7D0A', // Darker yellow for text on light backgrounds (Accessibility)
          },
          // Extended Dark/Slate Scale (Inter/Slate based)
          dark: {
            DEFAULT: '#0F172A', // Main Background (Slate 900)
            50: '#F8FAFC',
            100: '#F1F5F9',
            200: '#E2E8F0',
            300: '#CBD5E1',
            400: '#94A3B8',
            500: '#64748B',
            600: '#475569',
            700: '#334155',
            800: '#1E293B',
            900: '#0F172A',
            950: '#020617', // Deepest
          },
          light: '#F8FAFC'
        },
        // Semantic Colors
        success: {
          light: '#D1FAE5',
          DEFAULT: '#10B981',
          dark: '#047857'
        },
        error: {
          light: '#FEE2E2',
          DEFAULT: '#EF4444',
          dark: '#B91C1C'
        }
      },
      boxShadow: {
        'soft': '0 4px 20px -2px rgba(0, 0, 0, 0.05)',
        'glow': '0 0 20px rgba(255, 214, 0, 0.4)',
        'glass': '0 8px 32px 0 rgba(0, 0, 0, 0.3)',
        'inner-light': 'inset 0 2px 4px 0 rgba(255, 255, 255, 0.1)',
        'focus': '0 0 0 4px rgba(255, 214, 0, 0.3)', // Accessibility focus ring
      },
      animation: {
        'fade-in': 'fadeIn 0.6s ease-out forwards',
        'slide-up': 'slideUpFade 0.6s cubic-bezier(0.16, 1, 0.3, 1) forwards',
        'scale-in': 'scaleIn 0.4s cubic-bezier(0.16, 1, 0.3, 1) forwards',
      },
      keyframes: {
        fadeIn: {
          '0%': { opacity: '0' },
          '100%': { opacity: '1' },
        },
        slideUpFade: {
          '0%': { opacity: '0', transform: 'translateY(20px)' },
          '100%': { opacity: '1', transform: 'translateY(0)' },
        },
        scaleIn: {
          '0%': { opacity: '0', transform: 'scale(0.95)' },
          '100%': { opacity: '1', transform: 'scale(1)' },
        }
      }
    },
  },
  plugins: [],
}
