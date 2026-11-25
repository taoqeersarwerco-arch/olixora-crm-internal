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
        ink:          { DEFAULT: '#163E2B', soft: '#5C584F', muted: '#8C857B' },
        surface:      { DEFAULT: '#FFFFFF', alt: '#F5EFE4' },
        canvas:       '#FDFBF7',
        crema:        { DEFAULT: '#FDFBF7', soft: '#F5EFE4', card: '#FFFFFF', border: '#E2D9C8', hover: '#CFC4AE' },
        pine: {
          DEFAULT: '#163E2B',
          hover: '#0F2B1D',
          dark: '#0B2217',
          soft: '#E8F0EC',
          muted: '#D4E2DA',
          border: '#CFE0D7'
        },
        forest: {
          DEFAULT: '#163E2B',
          hover: '#0F2B1D',
          dark: '#0B2217',
          soft: '#E8F0EC',
          muted: '#D4E2DA',
          border: '#CFE0D7'
        },
        sage: {
          50: '#F7F3EA',
          100: '#E8F0EC',
          200: '#D4E2DA',
          300: '#AEC7B9',
          600: '#2F4C3D',
          700: '#163E2B',
          800: '#0F2B1D',
          900: '#0B2217'
        },
        coral:        { DEFAULT: '#FF6F59', hover: '#E65A45', light: '#FFF4F2', soft: '#FFEBE7', border: '#FFC6BC' },
        obsidian:     { DEFAULT: '#163E2B', light: '#23523B', border: '#2E664B' },
        border:       { DEFAULT: '#E6DFD1', hover: '#D4CBB8' },
        accent:       { DEFAULT: '#163E2B', soft: '#E8F0EC', hover: '#0F2B1D' },
        success:      { DEFAULT: '#163E2B' },
        warning:      { DEFAULT: '#FF6F59', soft: '#FFEBE7', border: '#FFC6BC' },
        danger:       { DEFAULT: '#FF6F59' },
      },
      boxShadow: {
        'sm':    '0 1px 3px rgba(22,62,43,0.04)',
        'md':    '0 4px 12px rgba(22,62,43,0.06)',
        'lg':    '0 8px 24px rgba(22,62,43,0.08)',
        'xl':    '0 12px 40px rgba(22,62,43,0.12)',
        'vertix': '0 4px 20px -2px rgba(22,62,43,0.04), 0 1px 2px rgba(22,62,43,0.02)',
        'vertix-hover': '0 12px 32px -4px rgba(22,62,43,0.08), 0 2px 4px rgba(22,62,43,0.03)',
        'vertix-coral': '0 8px 24px -4px rgba(255,111,89,0.32)',
        'inner-highlight': 'inset 0 1px 0 rgba(253,251,247,0.8)',
        'btn':   '0 1px 2px rgba(22,62,43,0.08), 0 2px 6px rgba(22,62,43,0.18)',
        'btn-hover': '0 2px 4px rgba(22,62,43,0.12), 0 4px 12px rgba(22,62,43,0.24)',
        'btn-secondary': '0 1px 2px rgba(22,62,43,0.04), inset 0 1px 0 rgba(253,251,247,0.9)',
        'btn-secondary-hover': '0 2px 8px rgba(22,62,43,0.07), inset 0 1px 0 rgba(253,251,247,1)',
        'floating': '0 16px 40px -8px rgba(22,62,43,0.18), 0 4px 12px rgba(22,62,43,0.06)',
        'dropdown': '0 10px 30px -4px rgba(22,62,43,0.12), 0 4px 12px rgba(22,62,43,0.05)',
      },
      borderRadius: {
        'card':  '16px',
        'btn':   '12px',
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
