/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        // Warm archival paper & printed ink
        paper: {
          DEFAULT: '#F6F3EC', // main canvas
          sheet: '#FFFDF9', // cards, ledger sheets, dossier panels
          inset: '#EFECE3', // table headers, recessed wells
        },
        ink: {
          DEFAULT: '#181816', // headlines, primary numbers, body
          primary: '#181816',
          secondary: '#57534A', // descriptions, axis labels
          muted: '#655F56', // footnotes, timestamps - darkened from #8A8478 for WCAG AA contrast (4.5:1) on paper-inset
          soft: '#57534A', // alias kept for continuity
        },
        rule: {
          hairline: '#DDD6C8',
          strong: '#B8AFA0',
        },
        // Semantic printed-ink accents (desaturated, print-authentic)
        vermilion: {
          DEFAULT: '#C43A27',
          bg: '#FBECE9',
        },
        emerald: {
          DEFAULT: '#136149',
          bg: '#E9F4EF',
        },
        ochre: {
          DEFAULT: '#8F500D', // darkened from #B26612 for WCAG AA contrast (4.5:1) on its own bg and on paper
          bg: '#FBF3E4',
        },
        cobalt: '#234B7A',
        slate: '#8A8478',
        // Legacy semantic aliases used across components - map onto the
        // printed-ink palette so existing tone="up/down/warn/brand" props
        // keep working without touching every call site.
        up: { DEFAULT: '#136149', dark: '#0E4C39', glow: 'rgba(19,97,73,0.14)' },
        down: { DEFAULT: '#C43A27', dark: '#9E2E1F', glow: 'rgba(196,58,39,0.14)' },
        warn: { DEFAULT: '#B26612', dark: '#8F5110', glow: 'rgba(178,102,18,0.14)' },
        brand: { DEFAULT: '#234B7A', dark: '#1B3A60', light: '#234B7A', glow: 'rgba(35,75,122,0.14)' },
      },
      fontFamily: {
        display: ['"Instrument Serif"', 'Georgia', 'serif'],
        body: ['"Plus Jakarta Sans"', 'sans-serif'],
        mono: ['"IBM Plex Mono"', 'monospace'],
      },
      boxShadow: {
        card: '2px 2px 0 0 var(--tw-shadow-color, #DDD6C8)',
        stack: '6px 6px 0 0 #E5DEC9',
        offset: '3px 3px 0 0 #C43A27',
        'offset-ink': '4px 4px 0 0 #DDD6C8',
      },
      backgroundImage: {
        'grid-fade': 'none',
      },
    },
  },
  plugins: [],
}
