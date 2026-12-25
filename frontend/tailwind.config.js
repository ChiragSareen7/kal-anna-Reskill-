/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        // Dark fintech / trading-terminal base
        base: {
          DEFAULT: '#0A0E17', // page background
          raised: '#111726', // card/panel background
          elevated: '#171F32', // nested panel / hover
        },
        ink: '#E7EBF3', // primary text (near-white, cool)
        'ink-soft': '#8891A7', // secondary / muted text
        border: 'rgba(255,255,255,0.08)',
        // Semantic accents (trading-app convention: green=good, red=bad)
        up: {
          DEFAULT: '#22D3A6',
          dark: '#0FA583',
          glow: 'rgba(34,211,166,0.35)',
        },
        down: {
          DEFAULT: '#FB5B6E',
          dark: '#E13A4E',
          glow: 'rgba(251,91,110,0.35)',
        },
        warn: {
          DEFAULT: '#F5B94D',
          dark: '#D9960F',
          glow: 'rgba(245,185,77,0.3)',
        },
        brand: {
          DEFAULT: '#6C8CFF',
          dark: '#4A66E0',
          light: '#9FB3FF',
          glow: 'rgba(108,140,255,0.35)',
        },
      },
      fontFamily: {
        display: ['"Bricolage Grotesque"', 'sans-serif'],
        body: ['Inter', '"Public Sans"', 'sans-serif'],
        mono: ['"IBM Plex Mono"', 'monospace'],
      },
      boxShadow: {
        card: '0 1px 0 0 rgba(255,255,255,0.04) inset, 0 10px 30px -12px rgba(0,0,0,0.6)',
        glow: '0 0 40px -8px var(--tw-shadow-color)',
      },
      backgroundImage: {
        'grid-fade':
          'linear-gradient(to bottom, rgba(108,140,255,0.08), transparent 60%), radial-gradient(circle at 20% 0%, rgba(108,140,255,0.15), transparent 40%), radial-gradient(circle at 80% 10%, rgba(34,211,166,0.12), transparent 35%)',
        'panel-gradient': 'linear-gradient(180deg, rgba(255,255,255,0.05), rgba(255,255,255,0.015))',
      },
      backdropBlur: {
        xs: '2px',
      },
    },
  },
  plugins: [],
}
