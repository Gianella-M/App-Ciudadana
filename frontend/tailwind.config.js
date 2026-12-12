/** @type {import('tailwindcss').Config} */
export default {
  darkMode: 'class',
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        // Geology/nature inspired palette
        // stone uses CSS variables so the whole app can switch to dark mode
        stone: {
          50: 'rgb(var(--stone-50) / <alpha-value>)',
          100: 'rgb(var(--stone-100) / <alpha-value>)',
          200: 'rgb(var(--stone-200) / <alpha-value>)',
          300: 'rgb(var(--stone-300) / <alpha-value>)',
          400: 'rgb(var(--stone-400) / <alpha-value>)',
          500: 'rgb(var(--stone-500) / <alpha-value>)',
          600: 'rgb(var(--stone-600) / <alpha-value>)',
          700: 'rgb(var(--stone-700) / <alpha-value>)',
          800: 'rgb(var(--stone-800) / <alpha-value>)',
          900: 'rgb(var(--stone-900) / <alpha-value>)',
        },
        // earth and fossil are also variable-driven so dark mode can retint
        // surfaces, borders and gradients from the same token set
        earth: {
          50: 'rgb(var(--earth-50) / <alpha-value>)',
          100: 'rgb(var(--earth-100) / <alpha-value>)',
          200: 'rgb(var(--earth-200) / <alpha-value>)',
          300: 'rgb(var(--earth-300) / <alpha-value>)',
          400: 'rgb(var(--earth-400) / <alpha-value>)',
          500: 'rgb(var(--earth-500) / <alpha-value>)',
          600: 'rgb(var(--earth-600) / <alpha-value>)',
          700: 'rgb(var(--earth-700) / <alpha-value>)',
          800: 'rgb(var(--earth-800) / <alpha-value>)',
          900: 'rgb(var(--earth-900) / <alpha-value>)',
        },
        nature: {
          50: '#f0fdf4',
          100: '#dcfce7',
          200: '#bbf7d0',
          300: '#86efac',
          400: '#4ade80',
          500: '#22c55e',
          600: '#16a34a',
          700: '#15803d',
          800: '#166534',
          900: '#14532d',
        },
        fossil: {
          50: 'rgb(var(--fossil-50) / <alpha-value>)',
          100: 'rgb(var(--fossil-100) / <alpha-value>)',
          200: 'rgb(var(--fossil-200) / <alpha-value>)',
          300: 'rgb(var(--fossil-300) / <alpha-value>)',
          400: 'rgb(var(--fossil-400) / <alpha-value>)',
          500: 'rgb(var(--fossil-500) / <alpha-value>)',
          600: 'rgb(var(--fossil-600) / <alpha-value>)',
          700: 'rgb(var(--fossil-700) / <alpha-value>)',
          800: 'rgb(var(--fossil-800) / <alpha-value>)',
          900: 'rgb(var(--fossil-900) / <alpha-value>)',
        },
        geology: {
          50: '#f9f7f4',
          100: '#f0ebe3',
          200: '#e3d9c9',
          300: '#d1c2a8',
          400: '#b8a686',
          500: '#9e8b6e',
          600: '#84735a',
          700: '#6b5d4d',
          800: '#564b40',
          900: '#463e36',
        },
        amber: {
          50: '#fffbeb',
          100: '#fef3c7',
          200: '#fde68a',
          300: '#fcd34d',
          400: '#fbbf24',
          500: '#f59e0b',
          600: '#d97706',
          700: '#b45309',
          800: '#92400e',
          900: '#78350f',
        }
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', 'sans-serif'],
      },
      boxShadow: {
        'soft': '0 2px 8px rgba(0, 0, 0, 0.08)',
        'medium': '0 4px 16px rgba(0, 0, 0, 0.1)',
        'large': '0 8px 32px rgba(0, 0, 0, 0.12)',
      }
    },
  },
  plugins: [],
}
