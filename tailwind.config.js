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
        canvas:       '#F3F4F7',
        coral:        { DEFAULT: '#FF5722', hover: '#F4511E', light: '#FFF2EE', soft: '#FFEBE5' },
        obsidian:     { DEFAULT: '#111318', light: '#1F242F', border: '#2B313F' },
        border:       { DEFAULT: '#E8E4DD', hover: '#D1CCC3' },
        accent:       { DEFAULT: '#FF5722', soft: '#FFF2EE', hover: '#F4511E' },
        success:      { DEFAULT: '#16A34A' },
        warning:      { DEFAULT: '#F59E0B' },
        danger:       { DEFAULT: '#DC2626' },
      },
      boxShadow: {
        'sm':    '0 1px 3px rgba(120,84,40,0.04)',
        'md':    '0 4px 12px rgba(120,84,40,0.06)',
        'lg':    '0 8px 24px rgba(120,84,40,0.08)',
        'xl':    '0 12px 40px rgba(120,84,40,0.12)',
        'vertix': '0 4px 20px -2px rgba(15,23,42,0.04), 0 1px 2px rgba(15,23,42,0.02)',
        'vertix-hover': '0 12px 32px -4px rgba(15,23,42,0.08), 0 2px 4px rgba(15,23,42,0.03)',
        'vertix-coral': '0 8px 24px -4px rgba(255,87,34,0.35)',
        'inner-highlight': 'inset 0 1px 0 rgba(255,255,255,0.6)',
        'btn':   '0 1px 2px rgba(15,20,25,0.08), 0 3px 12px rgba(37,99,235,0.26)',
        'btn-hover': '0 2px 4px rgba(15,20,25,0.08), 0 6px 20px rgba(37,99,235,0.34)',
        'btn-secondary': '0 1px 2px rgba(0,0,0,0.04), inset 0 1px 0 rgba(255,255,255,0.9)',
        'btn-secondary-hover': '0 2px 8px rgba(120,84,40,0.08), inset 0 1px 0 rgba(255,255,255,1)',
        'floating': '0 16px 40px -8px rgba(15,20,25,0.16), 0 4px 12px rgba(15,20,25,0.06)',
        'dropdown': '0 10px 30px -4px rgba(15,20,25,0.12), 0 4px 12px rgba(15,20,25,0.05)',
      },
      borderRadius: {
        'card':  '16px',   /* cards, modals */
        'btn':   '12px',   /* buttons, inputs, badges */
        'squircle': '28px',
        'squircle-lg': '32px',
      },
      transitionTimingFunction: {
        'spring':       'cubic-bezier(0.16, 1, 0.3, 1)',
        'spring-press': 'cubic-bezier(0.2, 0.8, 0.2, 1)',
        'spring-slow':  'cubic-bezier(0.32, 0.72, 0, 1)',
        'in-out':       'cubic-bezier(0.77, 0, 0.175, 1)',
      },
      transitionDuration: {
        'instant': '100ms',
        'fast':    '150ms',
        'normal':  '220ms',
        'slow':    '350ms',
      },
    },
  },
  plugins: [],
}
