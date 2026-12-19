/** @type {import('tailwindcss').Config} */
export default {
  darkMode: 'class',
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        // PowerPoint Tribe brand colors — from ppt.css design system
        primary: {
          50: '#E7F4F2',   // --mist
          100: '#C4ECE9',
          200: '#9DDCD6',
          300: '#6DC9C0',
          400: '#3DB8AD',
          500: '#13A89E',  // --teal (main brand color)
          600: '#0F8C83',
          700: '#0A6F68',
          800: '#0A544F',  // --teal-d
          900: '#063B37',
        },
        // Accent — coral CTA from PPT brand
        accent: {
          50: '#FEF2EE',
          100: '#FDE0D6',
          200: '#FCBFAC',
          300: '#F99A79',
          400: '#F68460',
          500: '#F36E47',  // --coral
          600: '#E05530',
          700: '#BB4225',
          800: '#963522',
          900: '#792D1F',
        },
        // PPT brand named tokens
        ink: '#0F2441',
        coral: '#F36E47',
        sun: '#FAC846',
        wine: '#781118',
        plum: '#731963',
        mist: '#E7F4F2',
        // Semantic colors — mapped to PPT brand
        background: '#F4F5F1',   // --bg
        foreground: '#0F2441',   // --ink
        muted: '#F4F5F1',       // --bg
        'muted-foreground': '#585D63', // --muted
        border: '#E7F4F2',      // --mist
        input: '#ffffff',
        ring: '#13A89E',        // --teal
        // Component specific
        card: {
          DEFAULT: '#ffffff',    // --paper
          foreground: '#0F2441', // --ink
        },
        popover: {
          DEFAULT: '#ffffff',
          foreground: '#0F2441',
        },
        secondary: {
          DEFAULT: '#E7F4F2',    // --mist
          foreground: '#0F2441',
        },
        destructive: {
          DEFAULT: '#781118',    // --wine
          foreground: '#ffffff',
        },
        // Status colors
        success: {
          DEFAULT: '#13A89E',    // --teal
          foreground: '#ffffff',
        },
        warning: {
          DEFAULT: '#FAC846',    // --sun
          foreground: '#0F2441',
        },
        info: {
          DEFAULT: '#13A89E',
          foreground: '#ffffff',
        },
      },
      borderRadius: {
        lg: '1rem',      // 16px — PPT --radius-sm
        md: '0.75rem',   // 12px
        sm: '0.5rem',    // 8px
        xl: '1.5rem',    // 24px — PPT --radius-md
        '2xl': '2rem',   // 32px — PPT --radius-lg
        pill: '999px',   // PPT --radius-pill
      },
      fontFamily: {
        sans: ['"Config Rounded"', 'Inter', 'system-ui', 'sans-serif'],
        display: ['"Moonstone"', 'cursive'],
      },
      fontSize: {
        xs: ['0.75rem', { lineHeight: '1rem' }],
        sm: ['0.875rem', { lineHeight: '1.25rem' }],
        base: ['1rem', { lineHeight: '1.5rem' }],
        lg: ['1.125rem', { lineHeight: '1.75rem' }],
        xl: ['1.25rem', { lineHeight: '1.75rem' }],
        '2xl': ['1.5rem', { lineHeight: '2rem' }],
        '3xl': ['1.875rem', { lineHeight: '2.25rem' }],
        '4xl': ['2.25rem', { lineHeight: '2.5rem' }],
      },
      boxShadow: {
        sm: '0 1px 2px 0 rgb(0 0 0 / 0.05)',
        DEFAULT: '0 1px 3px 0 rgb(0 0 0 / 0.1), 0 1px 2px -1px rgb(0 0 0 / 0.1)',
        md: '0 4px 6px -1px rgb(0 0 0 / 0.1), 0 2px 4px -2px rgb(0 0 0 / 0.1)',
        lg: '0 10px 15px -3px rgb(0 0 0 / 0.1), 0 4px 6px -4px rgb(0 0 0 / 0.1)',
        xl: '0 20px 25px -5px rgb(0 0 0 / 0.1), 0 8px 10px -6px rgb(0 0 0 / 0.1)',
      },
      animation: {
        'fade-in': 'fadeIn 0.5s ease-in-out',
        'slide-in': 'slideIn 0.3s ease-out',
        'slide-up': 'slideUp 0.3s ease-out',
        'scale-in': 'scaleIn 0.2s ease-out',
        'bounce-in': 'bounceIn 0.6s ease-out',
        'pulse-slow': 'pulse 3s cubic-bezier(0.4, 0, 0.6, 1) infinite',
      },
      keyframes: {
        fadeIn: {
          '0%': { opacity: '0' },
          '100%': { opacity: '1' },
        },
        slideIn: {
          '0%': { transform: 'translateX(-100%)' },
          '100%': { transform: 'translateX(0)' },
        },
        slideUp: {
          '0%': { transform: 'translateY(20px)', opacity: '0' },
          '100%': { transform: 'translateY(0)', opacity: '1' },
        },
        scaleIn: {
          '0%': { transform: 'scale(0.95)', opacity: '0' },
          '100%': { transform: 'scale(1)', opacity: '1' },
        },
        bounceIn: {
          '0%': { transform: 'scale(0.3)', opacity: '0' },
          '50%': { transform: 'scale(1.05)' },
          '70%': { transform: 'scale(0.9)' },
          '100%': { transform: 'scale(1)', opacity: '1' },
        },
      },
      spacing: {
        '18': '4.5rem',
        '72': '18rem',
        '84': '21rem',
        '96': '24rem',
      },
    },
  },
  plugins: [],
}