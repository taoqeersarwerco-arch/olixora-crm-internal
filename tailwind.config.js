/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      fontFamily: {
        sans: ['-apple-system', 'BlinkMacSystemFont', '"Inter"', 'sans-serif'],
        serif: ['-apple-system', 'BlinkMacSystemFont', '"Inter"', 'sans-serif'],
        mono: ['"JetBrains Mono"', 'ui-monospace', 'SFMono-Regular', 'monospace'],
      },
      colors: {
        ink:          { DEFAULT: '#1D3B2C', soft: '#4E5D55', muted: '#7A857E' },
        surface:      { DEFAULT: '#FFFFFF', alt: '#E9E4DA' },
        canvas:       '#E9E4DA',
        crema:        { DEFAULT: '#E9E4DA', soft: '#DFD9CD', card: '#FFFFFF', border: '#D4CEC2', hover: '#C4BDB0' },
        pine: {
          DEFAULT: '#1D3B2C',
          hover: '#142B1F',
          dark: '#0E2017',
          soft: '#E6EFEA',
          muted: '#CFE0D7',
          border: '#C4D6CC'
        },
        forest: {
          DEFAULT: '#1D3B2C',
          hover: '#142B1F',
          dark: '#0E2017',
          soft: '#E6EFEA',
          muted: '#CFE0D7',
          border: '#C4D6CC'
        },
        sage: {
          50: '#F7F4EE',
          100: '#E6EFEA',
          200: '#CFE0D7',
          300: '#A9C3B5',
          600: '#2D5943',
          700: '#1D3B2C',
          800: '#142B1F',
          900: '#0E2017'
        },
        coral:        { DEFAULT: '#FF4A1C', hover: '#E03C12', light: '#FFF3F0', soft: '#FFEBE5', border: '#FFBCA8' },
        obsidian:     { DEFAULT: '#1D3B2C', light: '#264D3A', border: '#2D5943' },
        border:       { DEFAULT: '#D4CEC2', hover: '#C4BDB0' },
        accent:       { DEFAULT: '#1D3B2C', soft: '#E6EFEA', hover: '#142B1F' },
        success:      { DEFAULT: '#1D3B2C' },
        warning:      { DEFAULT: '#FF4A1C', soft: '#FFEBE5', border: '#FFBCA8' },
        danger:       { DEFAULT: '#FF4A1C' },
      },
      boxShadow: {
        'sm':    '0 1px 3px rgba(29,59,44,0.05)',
        'md':    '0 4px 12px rgba(29,59,44,0.07)',
        'lg':    '0 8px 24px rgba(29,59,44,0.09)',
        'xl':    '0 12px 40px rgba(29,59,44,0.13)',
        'vertix': '0 4px 20px -2px rgba(29,59,44,0.05), 0 1px 2px rgba(29,59,44,0.03)',
        'vertix-hover': '0 12px 32px -4px rgba(29,59,44,0.10), 0 2px 4px rgba(29,59,44,0.04)',
        'vertix-coral': '0 8px 24px -4px rgba(255,74,28,0.32)',
        'inner-highlight': 'inset 0 1px 0 rgba(255,255,255,0.75)',
        'btn':   '0 1px 2px rgba(29,59,44,0.08), 0 2px 6px rgba(29,59,44,0.18)',
        'btn-hover': '0 2px 4px rgba(29,59,44,0.12), 0 4px 12px rgba(29,59,44,0.24)',
        'btn-secondary': '0 1px 2px rgba(29,59,44,0.04), inset 0 1px 0 rgba(255,255,255,0.9)',
        'btn-secondary-hover': '0 2px 8px rgba(29,59,44,0.08), inset 0 1px 0 rgba(255,255,255,1)',
        'floating': '0 16px 40px -8px rgba(29,59,44,0.18), 0 4px 12px rgba(29,59,44,0.06)',
        'dropdown': '0 10px 30px -4px rgba(29,59,44,0.12), 0 4px 12px rgba(29,59,44,0.05)',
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
