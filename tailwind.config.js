/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      fontFamily: {
        sans: ['Outfit', 'sans-serif'],
      },
      colors: {
        ink:          { DEFAULT: '#0F1419', soft: '#536471', muted: '#8B98A5' },
        surface:      { DEFAULT: '#FDFCFA', alt: '#F5F3EF' },
        border:       { DEFAULT: '#E8E4DD', hover: '#D1CCC3' },
        accent:       { DEFAULT: '#2563EB', soft: '#EFF6FF', hover: '#1D4ED8' },
        success:      { DEFAULT: '#16A34A' },
        warning:      { DEFAULT: '#F59E0B' },
        danger:       { DEFAULT: '#DC2626' },
      },
      boxShadow: {
        'sm':    '0 1px 3px rgba(120,84,40,0.04)',
        'md':    '0 4px 12px rgba(120,84,40,0.06)',
        'lg':    '0 8px 24px rgba(120,84,40,0.08)',
        'xl':    '0 12px 40px rgba(120,84,40,0.12)',
        'inner-highlight': 'inset 0 1px 0 rgba(255,255,255,0.6)',
        'btn':   '0 2px 8px rgba(37,99,235,0.25)',
      },
      borderRadius: {
        'card':  '16px',   /* cards, modals */
        'btn':   '12px',   /* buttons, inputs, badges */
      },
      transitionTimingFunction: {
        'spring':      'cubic-bezier(0.23, 1, 0.32, 1)',
        'spring-slow': 'cubic-bezier(0.32, 0.72, 0, 1)',
        'in-out':      'cubic-bezier(0.77, 0, 0.175, 1)',
      },
      transitionDuration: {
        'fast':   '150ms',
        'normal': '250ms',
        'slow':   '400ms',
      },
    },
  },
  plugins: [],
}
