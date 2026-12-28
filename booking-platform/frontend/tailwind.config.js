/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{vue,js,ts,jsx,tsx}'],
  theme: {
    /**
     * SZTYWNE BREAKPOINTY (mobile-first: style bazowe = telefon, potem rosną).
     * Jeden zestaw dla całej aplikacji – bez breakpointów „pomiędzy".
     *  xs   360px  małe telefony
     *  sm   640px  duże telefony / małe tablety
     *  md   768px  tablet pionowo
     *  lg   1024px tablet poziomo / mały laptop
     *  xl   1280px desktop
     *  2xl  1536px duży desktop
     * Kolejność jest istotna – Tailwind nadpisuje klasy w tej kolejności.
     */
    screens: {
      xs: '360px',
      sm: '640px',
      md: '768px',
      lg: '1024px',
      xl: '1280px',
      '2xl': '1536px',
    },
    extend: {
      colors: {
        ink: {
          950: '#0B0C0E',
          900: '#111214',
          800: '#1A1C20',
          700: '#23262B',
          600: '#2E3238',
          500: '#4A4F57',
          400: '#6B7178',
          300: '#9AA0A6',
          200: '#C9CDD2',
          100: '#E7E9EC',
          50: '#F5F6F7',
        },
        gold: {
          50: '#FBF7EC',
          100: '#F5EBD0',
          200: '#EBD7A3',
          300: '#DFC072',
          400: '#D2A94A',
          500: '#B08D57',
          600: '#96723D',
          700: '#7A5B2E',
        },
      },
      fontFamily: {
        display: ['"Playfair Display"', 'Georgia', 'serif'],
        sans: ['Inter', 'system-ui', '-apple-system', 'Segoe UI', 'sans-serif'],
      },
      boxShadow: {
        card: '0 1px 2px rgba(11,12,14,.06), 0 8px 24px -12px rgba(11,12,14,.18)',
        lift: '0 2px 4px rgba(11,12,14,.06), 0 24px 48px -20px rgba(11,12,14,.28)',
        gold: '0 8px 24px -10px rgba(176,141,87,.55)',
      },
      borderRadius: {
        '4xl': '2rem',
      },
      keyframes: {
        'fade-up': {
          '0%': { opacity: '0', transform: 'translateY(10px)' },
          '100%': { opacity: '1', transform: 'translateY(0)' },
        },
        shimmer: {
          '0%': { backgroundPosition: '-500px 0' },
          '100%': { backgroundPosition: '500px 0' },
        },
      },
      animation: {
        'fade-up': 'fade-up .45s cubic-bezier(.2,.7,.2,1) both',
        shimmer: 'shimmer 1.4s linear infinite',
      },
    },
  },
  plugins: [],
}
