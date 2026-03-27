/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ['./src/**/*.{js,jsx}'],
  theme: {
    extend: {
      fontFamily: {
        syne: ['Syne', 'sans-serif'],
        dm:   ['DM Sans', 'sans-serif'],
        mono: ['Space Mono', 'monospace'],
      },
      colors: {
        bg:       '#0a0a0f',
        surface:  '#111118',
        surface2: '#18181f',
        border:   '#2a2a3a',
        accent:   '#6c63ff',
        accent2:  '#ff6584',
        accent3:  '#43e97b',
        accent4:  '#f9a825',
        muted:    '#7070a0',
      },
    },
  },
  plugins: [],
};
