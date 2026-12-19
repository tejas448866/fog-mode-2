/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        linen: {
          50: '#FDFBF8',
          100: '#FAF7F2',
          200: '#F4F0E8',
          300: '#EAE2D5',
          400: '#DDD3C4',
        },
        espresso: {
          900: '#2E1D13',
          800: '#3B2619',
          700: '#462E1F',
          600: '#5A3E2B',
          500: '#765B47',
          400: '#9A8270',
        },
        sage: {
          700: '#465F33',
          600: '#567540',
          500: '#6B8C52',
          400: '#87A96B',
          100: '#EBF2E4',
          50: '#F4F8F0',
        },
        amberrail: {
          700: '#9B5A0E',
          600: '#B86E14',
          500: '#D5851F',
          400: '#E5A143',
          100: '#FBF0DD',
          50: '#FEF8EC',
        },
        terracotta: {
          700: '#9A3F16',
          500: '#C86428',
          100: '#FBEAE0',
        },
        crimsonrail: {
          700: '#8E2626',
          500: '#B83B3B',
          100: '#FBEAEA',
        },
        // Warm aliases preserving legacy class references if any exist
        navy: {
          950: '#F4F0E8',
          900: '#FAF7F2',
          800: '#EAE2D5',
          700: '#DDD3C4',
        },
        electric: {
          400: '#87A96B',
          500: '#6B8C52',
          600: '#462E1F',
        },
        cyanpulse: {
          400: '#D5851F',
          500: '#B86E14',
        },
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', '-apple-system', 'sans-serif'],
        display: ['Space Grotesk', 'Inter', 'system-ui', 'sans-serif'],
        editorial: ['Newsreader', 'Georgia', 'Cambria', 'serif'],
        mono: ['JetBrains Mono', 'ui-monospace', 'SFMono-Regular', 'monospace'],
      },
    },
  },
  plugins: [],
};
