/** @type {import('tailwindcss').Config} */
module.exports = {
  darkMode: 'class',
  content: [
    './pages/**/*.{ts,tsx}',
    './components/**/*.{ts,tsx}'
  ],
  theme: {
    container: {
      center: true,
      padding: '1rem',
      screens: {
        '2xl': '1280px'
      }
    },
    extend: {
      fontFamily: {
        sans: ['Inter', 'ui-sans-serif', 'system-ui']
      },
      colors: {
        brand: {
          50: '#f0f8ff',
          100: '#dbeefe',
          200: '#b8dcfd',
          300: '#84c5fb',
          400: '#4aaaf8',
          500: '#1d8df5',
          600: '#0d6fd1',
          700: '#0b58a6',
          800: '#0e4a84',
          900: '#133e6b',
          950: '#0b2745'
        }
      },
      borderRadius: {
        'xl': '1rem'
      },
      boxShadow: {
        soft: '0 2px 4px -2px rgba(0,0,0,0.08), 0 4px 6px -1px rgba(0,0,0,0.08)'
      },
      keyframes: {
        fadeIn: {
          from: { opacity: 0 },
          to: { opacity: 1 }
        },
        slideUp: {
          '0%': { opacity: 0, transform: 'translateY(4px)' },
          '100%': { opacity: 1, transform: 'translateY(0)' }
        }
      },
      animation: {
        fadeIn: 'fadeIn 0.3s ease-in-out',
        slideUp: 'slideUp 0.35s ease'
      }
    }
  },
  plugins: [require('@tailwindcss/typography')]
};
