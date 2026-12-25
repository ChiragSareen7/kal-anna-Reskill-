/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        paper: '#F4EFE4',
        'paper-dark': '#E9E2D2',
        ink: '#1C1B19',
        'ink-soft': '#524E46',
        orange: {
          DEFAULT: '#E4572E',
          dark: '#C13F1C',
        },
        green: {
          DEFAULT: '#2F7D5B',
          dark: '#1F5D41',
        },
        amber: {
          DEFAULT: '#E0A526',
          dark: '#B8820F',
        },
        navy: {
          DEFAULT: '#14213D',
          light: '#1F3159',
        },
      },
      fontFamily: {
        display: ['"Bricolage Grotesque"', 'sans-serif'],
        body: ['"Public Sans"', 'Inter', 'sans-serif'],
        mono: ['"IBM Plex Mono"', 'monospace'],
        hand: ['Caveat', 'cursive'],
      },
      boxShadow: {
        ledger: '0 1px 0 0 rgba(28,27,25,0.08)',
        card: '0 2px 10px rgba(28,27,25,0.08)',
      },
      backgroundImage: {
        'ledger-lines':
          'repeating-linear-gradient(to bottom, transparent, transparent 35px, rgba(28,27,25,0.07) 35px, rgba(28,27,25,0.07) 36px)',
      },
    },
  },
  plugins: [],
}
