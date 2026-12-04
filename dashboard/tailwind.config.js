/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./*.html",
    "./assets/**/*.js"
  ],
  theme: {
    extend: {
      fontFamily: {
        sans: ['"Plus Jakarta Sans"', 'system-ui', '-apple-system', 'sans-serif'],
        display: ['"Plus Jakarta Sans"', 'system-ui', '-apple-system', 'sans-serif'],
        mono: ['"JetBrains Mono"', 'ui-monospace', 'SFMono-Regular', 'monospace'],
      },
      colors: {
        ink: {
          50: '#f4f4f5',
          100: '#e7e5e4',
          200: '#d6d3d1',
          300: '#c6c2bd',
          400: '#a8a29e',
          500: '#8e8985',
          600: '#76726e',
          700: '#5f5d5b',
          800: '#444240',
          900: '#292524',
          950: '#0f0e0d',
        },
        copper: {
          50: '#fdf2e9',
          100: '#fbe7d6',
          200: '#f7d5b4',
          300: '#f3c28f',
          400: '#edaa65',
          500: '#d97706',
          600: '#b45309',
          700: '#92400e',
          800: '#78350f',
          900: '#451a03',
          950: '#1c0a00',
        },
        amber: {
          50: '#fffbeb',
          100: '#fef3c7',
          200: '#fde68a',
          300: '#fcd34d',
          400: '#fbbf24',
          500: '#f59e0b',
          600: '#d97706',
          700: '#b45309',
        },
        surface: {
          50: '#fafafa',
          100: '#f5f5f4',
          200: '#e7e5e4',
          300: '#d6d3d1',
          800: '#3f3f3f',
          900: '#292524',
          950: '#0f0e0d',
        },
        slate: {
          900: '#0f172a',
          950: '#020617',
        }
      },
      borderWidth: {
        '3': '3px',
        '4': '4px',
        '5': '5px',
      },
      fontSize: {
        'display-sm': ['2rem', { lineHeight: '1.1', fontWeight: '800', letterSpacing: '-0.02em' }],
        'display-md': ['3rem', { lineHeight: '1.05', fontWeight: '800', letterSpacing: '-0.03em' }],
        'display-lg': ['4rem', { lineHeight: '1', fontWeight: '800', letterSpacing: '-0.04em' }],
        'caption': ['0.75rem', { lineHeight: '1.5', fontWeight: '500', letterSpacing: '0.05em' }],
      },
      spacing: {
        '18': '4.5rem',
        '22': '5.5rem',
        '88': '22rem',
        '128': '32rem',
      },
      boxShadow: {
        'brutal': '4px 4px 0px 0px #000000',
        'brutal-copper': '4px 4px 0px 0px #b45309',
        'brutal-amber': '4px 4px 0px 0px #d97706',
        'card': '2px 2px 0px 0px #000000',
      },
      borderRadius: {
        'none': '0',
        'sm': '0.125rem',
        'lg': '0.5rem',
      },
      backgroundImage: {
        'mesh': 'url("data:image/svg+xml,%3Csvg width=\'60\' height=\'60\' viewBox=\'0 0 60 60\' xmlns=\'http://www.w3.org/2000/svg\'%3E%3Cpath d=\'M30 0L60 30L30 60L0 30Z\' fill=\'none\' stroke=\'%23e7e5e4\' stroke-width=\'0.5\'/%3E%3C/svg%3E")',
      },
      animation: {
        'fade-in-up': 'fadeInUp 0.6s ease-out forwards',
        'fade-in': 'fadeIn 0.4s ease-out forwards',
        'count-up': 'countUp 1.2s ease-out forwards',
      },
      keyframes: {
        fadeInUp: {
          '0%': { opacity: '0', transform: 'translateY(20px)' },
          '100%': { opacity: '1', transform: 'translateY(0)' },
        },
        fadeIn: {
          '0%': { opacity: '0' },
          '100%': { opacity: '1' },
        },
        countUp: {
          '0%': { transform: 'scale(0.9)', opacity: '0' },
          '100%': { transform: 'scale(1)', opacity: '1' },
        },
      },
    },
  },
  plugins: [],
}