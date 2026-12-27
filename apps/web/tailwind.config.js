/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        navy: '#0F172A',
        aura: { DEFAULT: '#6D28D9', dark: '#5B21B6', soft: '#F5F3FF' },
        deal: '#F59E0B',
        surface: '#F8FAFC',
        success: '#16A34A',
      },
      fontFamily: { sans: ['"Inter Variable"', 'system-ui', 'sans-serif'] },
      borderRadius: { card: '16px', btn: '12px' },
      boxShadow: {
        soft: '0 1px 2px rgba(15,23,42,.05), 0 4px 16px rgba(15,23,42,.06)',
        lift: '0 12px 32px rgba(15,23,42,.12)',
      },
      maxWidth: { site: '1280px' },
    },
  },
};
