/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        safe: {
          50: '#ecfdf5',
          100: '#d1fae5',
          500: '#10b981',
          600: '#059669',
          700: '#047857',
        },
        warning: {
          500: '#f59e0b',
        },
        danger: {
          500: '#ef4444',
          600: '#dc2626',
        },
        night: {
          900: '#0b0f19',
          800: '#111827',
          700: '#1f2937',
        }
      }
    },
  },
  plugins: [],
}
