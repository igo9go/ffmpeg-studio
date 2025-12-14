/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        'bg-dark': '#1a1a2e',
        'sidebar': '#16213e',
        'card': '#0f3460',
        'primary': '#e94560',
        'primary-hover': '#ff6b6b',
        'text': '#eaeaea',
        'text-muted': '#a0a0a0',
      },
    },
  },
  plugins: [],
}
