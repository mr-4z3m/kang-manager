/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        'kong-blue': '#0033a1',
        'kong-sidebar': '#f8f8f8',
        'kong-sidebar-active': '#eef4fb',
        'kong-text': '#0b172d',
      },
    },
  },
  plugins: [],
}
