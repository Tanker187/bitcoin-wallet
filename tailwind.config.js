/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        bitcoin: {
          50: '#fffdf5',
          100: '#fef7e6',
          200: '#fdeac7',
          300: '#fbd89d',
          400: '#f7bc4e',
          500: '#f2a900', // Bitcoin Orange
          600: '#d98b00',
          700: '#b26802',
          800: '#90510a',
          900: '#76430d',
        }
      }
    },
  },
  plugins: [],
}
