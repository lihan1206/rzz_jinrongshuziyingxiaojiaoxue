/** @type {import('tailwindcss').Config} */

export default {
  darkMode: "class",
  content: ["./index.html", "./src/**/*.{js,ts,vue}"],
  theme: {
    container: {
      center: true,
    },
    extend: {
      colors: {
        primary: {
          50: '#E8EDF4',
          100: '#C5D1E3',
          200: '#8FA3C7',
          300: '#5A75AB',
          400: '#2E4D7A',
          500: '#1B3A5C',
          600: '#162F4A',
          700: '#112438',
          800: '#0C1926',
          900: '#070E14',
        },
        accent: {
          50: '#F5EFE3',
          100: '#E8D9BF',
          200: '#D4BC8F',
          300: '#C9A96E',
          400: '#B8944F',
          500: '#A07D3A',
          600: '#83642E',
          700: '#664C23',
          800: '#4A3719',
          900: '#2E220F',
        },
        surface: {
          50: '#F5F6FA',
          100: '#E8EAF0',
          200: '#D1D5E0',
          300: '#B0B7C8',
          400: '#718096',
          500: '#4A5568',
          600: '#2D3748',
          700: '#1A202C',
          800: '#111827',
          900: '#0A0F1A',
        }
      },
      fontFamily: {
        sans: ['"Noto Sans SC"', 'system-ui', '-apple-system', 'sans-serif'],
      },
    },
  },
  plugins: [],
};
