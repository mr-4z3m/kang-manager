/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        // Kong colors based on reference
        'kong-blue': '#003459',
        'kong-text': '#001729',
        'kong-sidebar': '#f8f8f8',
        'kong-sidebar-active': '#eef2f5',
      }
    },
  },
  plugins: [],
}
