/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [
    './app/**/*.{js,ts,jsx,tsx,mdx}',
    './components/**/*.{js,ts,jsx,tsx,mdx}',
    './lib/**/*.{js,ts,jsx,tsx,mdx}',
  ],
  theme: {
    extend: {
      // Typography
      fontFamily: {
        sans: ['Inter', 'system-ui', 'sans-serif'],
        mono: ['JetBrains Mono', 'monospace'],
      },
      fontSize: {
        'display': ['3.5rem', { lineHeight: '1.1', letterSpacing: '-0.02em' }],
        'h1': ['2.25rem', { lineHeight: '1.2', letterSpacing: '-0.01em' }],
        'h2': ['1.5rem', { lineHeight: '1.3' }],
        'h3': ['1.25rem', { lineHeight: '1.4' }],
        'body': ['1rem', { lineHeight: '1.6' }],
        'small': ['0.875rem', { lineHeight: '1.5' }],
        'caption': ['0.75rem', { lineHeight: '1.4' }],
      },
      // Colors - Sitra Brand
      colors: {
        sitra: {
          // Primary (Black & White foundation)
          black: '#000000',
          white: '#FFFFFF',
          // Neutrals (for hierarchy)
          gray: {
            50: '#FAFAFA',
            100: '#F5F5F5',
            200: '#E5E5E5',
            300: '#D4D4D4',
            400: '#A3A3A3',
            500: '#737373',
            600: '#525252',
            700: '#404040',
            800: '#262626',
            900: '#171717',
          },
          // Accent Colors (from Sitra auxiliary palette - use meaningfully)
          mint: '#bfe0d1',
          sky: '#c9dbec',
          blush: '#fde8ed',
          sage: '#e0f3d0',
          peach: '#ffead3',
          rose: '#facdd9',
          ice: '#d7f2fa',
          sun: '#ffef7f',
        },
      },
      // Border Radius
      borderRadius: {
        'card': '1rem',
        'button': '0.5rem',
        'input': '0.5rem',
        'badge': '9999px',
      },
      // Shadows
      boxShadow: {
        'card': '0 1px 3px rgba(0, 0, 0, 0.08)',
        'card-hover': '0 4px 12px rgba(0, 0, 0, 0.1)',
        'input-focus': '0 0 0 2px rgba(0, 0, 0, 0.1)',
      },
    },
  },
  plugins: [],
};
