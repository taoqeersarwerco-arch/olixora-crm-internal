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
        serif: ['Fraunces', 'Georgia', 'serif'],
      },
      colors: {
        ink:          { DEFAULT: '#111827', soft: '#4B5563', muted: '#9CA3AF' },
        surface:      { DEFAULT: '#FFFFFF', alt: '#F8F9FA' },
        canvas:       '#F8F9FA',
        forest: {
          DEFAULT: '#1E5338',
          hover: '#163E2B',
          dark: '#123826',
          soft: '#EAF3ED',
          muted: '#D4E7DC',
          border: '#DCE7E1'
        },
        sage: {
          50: '#F4F8F5',
          100: '#EAF3ED',
          200: '#D4E7DC',
          300: '#B0D3BF',
          600: '#2A7A52',
          700: '#1E5338',
          800: '#163E2B',
          900: '#123826'
        },
        coral:        { DEFAULT: '#FF5722', hover: '#F4511E', light: '#FFF2EE', soft: '#FFEBE5' },
        obsidian:     { DEFAULT: '#111318', light: '#1F242F', border: '#2B313F' },
        border:       { DEFAULT: '#EBECEB', hover: '#D1D5DB' },
        accent:       { DEFAULT: '#1E5338', soft: '#EAF3ED', hover: '#163E2B' },
        success:      { DEFAULT: '#16A34A' },
        warning:      { DEFAULT: '#D97706', soft: '#FBF4EA', border: '#F7E5C8' },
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
      keyframes: {
        modalIn: {
          '0%': { opacity: '0', transform: 'scale(0.96) translateY(8px)' },
          '100%': { opacity: '1', transform: 'scale(1) translateY(0)' },
        },
        dropdownIn: {
          '0%': { opacity: '0', transform: 'scale(0.96) translateY(-4px)' },
          '100%': { opacity: '1', transform: 'scale(1) translateY(0)' },
        },
        fadeIn: {
          '0%': { opacity: '0' },
          '100%': { opacity: '1' },
        },
        slideUp: {
          '0%': { opacity: '0', transform: 'translateY(8px)' },
          '100%': { opacity: '1', transform: 'translateY(0)' },
        }
      },
      animation: {
        'modal': 'modalIn 200ms cubic-bezier(0.16, 1, 0.3, 1) forwards',
        'dropdown': 'dropdownIn 150ms cubic-bezier(0.23, 1, 0.32, 1) forwards',
        'fade': 'fadeIn 140ms ease-out forwards',
        'slide-up': 'slideUp 160ms cubic-bezier(0.16, 1, 0.3, 1) forwards',
      },
    },
  },
  plugins: [],
}
