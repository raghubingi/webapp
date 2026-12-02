/** @type {import('tailwindcss').Config} */
export default {
  darkMode: ["class"],
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      fontFamily: {
        sans: ['Plus Jakarta Sans', 'Inter', '-apple-system', 'BlinkMacSystemFont', 'Segoe UI', 'sans-serif'],
      },
      colors: {
        obsidian: {
          DEFAULT: '#0C1214',
          50: '#F6F5F1',
          100: '#ECEAE3',
          700: '#1C282B',
          800: '#131C1E',
          900: '#0C1214',
          950: '#070B0C',
        },
        brand: {
          DEFAULT: '#0F766E',
          bright: '#14B8A6',
          hover: '#115E59',
          light: '#F0FDFA',
          gold: '#D97706',
          'gold-light': '#FEF3C7',
        },
        surface: {
          bg: '#F6F5F1',
          card: '#FFFFFF',
          border: '#E5E3DC',
        },
        ink: {
          main: '#11181C',
          secondary: '#5C6B73',
        },
        glass: {
          light: 'rgba(255, 255, 255, 0.65)',
          'light-elevated': 'rgba(255, 255, 255, 0.78)',
          dark: 'rgba(13, 20, 23, 0.62)',
          'dark-elevated': 'rgba(17, 26, 30, 0.78)',
          'border-light': 'rgba(255, 255, 255, 0.58)',
          'border-dark': 'rgba(255, 255, 255, 0.11)',
        },
      },
      boxShadow: {
        'card': '0 1px 2px rgba(12, 18, 20, 0.04), 0 4px 14px -2px rgba(12, 18, 20, 0.05)',
        'card-hover': '0 14px 30px -8px rgba(15, 118, 110, 0.14), 0 4px 12px -4px rgba(12, 18, 20, 0.06)',
        'dock': '0 20px 45px -12px rgba(7, 11, 12, 0.45)',
        'modal': '0 28px 60px -15px rgba(12, 18, 20, 0.30)',
        'glass': '0 8px 32px -8px rgba(12, 18, 20, 0.08), inset 0 1px 0 0 rgba(255, 255, 255, 0.65)',
        'glass-hover': '0 16px 40px -10px rgba(15, 118, 110, 0.16), 0 4px 14px -4px rgba(12, 18, 20, 0.08), inset 0 1px 0 0 rgba(255, 255, 255, 0.8)',
        'glass-dark': '0 10px 36px -8px rgba(0, 0, 0, 0.48), inset 0 1px 0 0 rgba(255, 255, 255, 0.12)',
        'glass-dock': '0 20px 50px -12px rgba(7, 11, 12, 0.42), inset 0 1px 0 0 rgba(255, 255, 255, 0.22)',
        'glass-modal': '0 32px 72px -16px rgba(7, 11, 12, 0.36), inset 0 1px 0 0 rgba(255, 255, 255, 0.35)',
      },
      backdropBlur: {
        'xs': '4px',
        '2xl': '32px',
        '3xl': '48px',
      },
      borderRadius: {
        'xl': '0.95rem',
        '2xl': '1.25rem',
      },
      keyframes: {
        flashSweep: {
          '0%': { transform: 'translateX(-130%) skewX(-18deg)', opacity: '0' },
          '20%': { opacity: '0.95' },
          '100%': { transform: 'translateX(230%) skewX(-18deg)', opacity: '0' },
        },
        contentSweep: {
          '0%': { opacity: '0.78', transform: 'translateY(6px)' },
          '100%': { opacity: '1', transform: 'translateY(0)' },
        },
      },
      animation: {
        'flash-sweep': 'flashSweep 560ms cubic-bezier(0.22, 1, 0.36, 1) forwards',
        'content-sweep': 'contentSweep 380ms cubic-bezier(0.22, 1, 0.36, 1)',
      },
    },
  },
  plugins: [require("tailwindcss-animate")],
}
