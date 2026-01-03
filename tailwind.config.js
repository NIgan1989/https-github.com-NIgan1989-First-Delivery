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
      spacing: {
        'safe': 'env(safe-area-inset-bottom)',
        '18': '4.5rem', // 72px - ideal for navbars
        '13': '3.25rem', // 52px - ideal for buttons
      },
      borderRadius: {
        '3xl': '1.25rem', // 20px
        '4xl': '1.5rem',  // 24px
      },
      colors: {
        brand: {
          yellow: '#FFC107',
          dark: '#111827',
          light: '#F3F4F6'
        }
      }
    },
  },
  plugins: [],
}