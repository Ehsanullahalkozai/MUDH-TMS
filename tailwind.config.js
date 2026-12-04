/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        primary: {
          navy: '#0A192F',
          gold: '#D4AF37',
          lightGold: '#C8A24A',
        },
        surface: '#FAF8F2',
        text: '#111827',
      },
      fontFamily: {
        sans: ['Plus Jakarta Sans', 'Tahoma', 'sans-serif'],
        nastaliq: ['Noto Nastaliq Urdu', 'IranNastaliq', 'Tahoma', 'serif'],
      },
      borderRadius: {
        '4xl': '24px',
        '5xl': '32px',
      },
      boxShadow: {
        'gold': '0 2px 8px rgba(200,162,74,0.12)',
        'card': '0 8px 24px rgba(15,23,42,0.06)',
      },
    },
  },
  plugins: [],
}