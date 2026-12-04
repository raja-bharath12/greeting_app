/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  darkMode: 'class',
  theme: {
    extend: {
      fontFamily: {
        sans: ['"Plus Jakarta Sans"', '"Noto Sans Tamil"', '"Noto Sans Devanagari"', 'system-ui', 'sans-serif'],
        serif: ['"Playfair Display"', '"Cormorant Garamond"', 'Georgia', 'serif'],
        display: ['"Space Grotesk"', '"Plus Jakarta Sans"', 'sans-serif'],
      },
      colors: {
        wishora: {
          ink: '#0d0b14',
          plum: '#1b1430',
          gold: '#e5b84b',
          rose: '#f43f5e',
          cream: '#fdfaf6',
        },
      },
      boxShadow: {
        glow: '0 20px 60px -15px rgba(229, 184, 75, 0.35)',
        glass: '0 12px 40px rgba(13, 11, 20, 0.14)',
      },
    },
  },
  plugins: [],
};
