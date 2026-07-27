/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  darkMode: 'class',
  theme: {
    extend: {
      colors: {
        primary: {
          50: '#fef3f2',
          100: '#fee4e2',
          200: '#fecdc9',
          300: '#fcaaa4',
          400: '#f87171',
          500: '#ef4444',
          600: '#dc2626',
          700: '#b91c1c',
          800: '#991b1b',
          900: '#7f1d1d',
        },
        cubo: {
          orange: '#C99B1A',
          dark: '#1a1a2e',
          gray: '#f8fafc',
        },
        mustard: {
          50: '#fdf8e8',
          100: '#faefc5',
          200: '#f5df8c',
          300: '#eecb4a',
          400: '#e5b725',
          500: '#c99b1a',
          600: '#a67a14',
          700: '#7d5b11',
          800: '#5c4312',
          900: '#3d2e10',
        },
      },
    },
  },
  plugins: [],
};
