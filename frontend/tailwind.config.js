/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        maroon: {
          50: '#FDF4F5',
          100: '#F9E6E8',
          200: '#F0C7CC',
          700: '#5A1F25',
          800: '#47181D',
          900: '#351317',
          950: '#240C0F',
        },
        gold: {
          100: '#FAF3E3',
          200: '#F2E2BC',
          400: '#C9A45D',
          500: '#B38B45',
          600: '#9A7432',
          700: '#7D5C24',
        },
        ivory: {
          50: '#F7F4ED',
          100: '#F2EDE2',
        },
        stonebg: {
          100: '#EFECE3',
          200: '#EAE5D9',
          300: '#DCD5C7',
          400: '#C7BEAD',
        },
        ink: {
          900: '#252525',
          700: '#3F3D39',
          600: '#57534E',
          500: '#737373',
        },
      },
      fontFamily: {
        sans: ['"Inter"', '"Noto Sans Tamil"', 'system-ui', '-apple-system', 'sans-serif'],
        tamil: ['"Noto Sans Tamil"', '"Latha"', '"Inter"', 'sans-serif'],
      },
      boxShadow: {
        stone: '0 1px 2px rgba(53, 19, 23, 0.06)',
        panel: '0 4px 16px rgba(53, 19, 23, 0.08)',
      },
    },
  },
  plugins: [],
};
