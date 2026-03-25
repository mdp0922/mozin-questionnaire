/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{vue,js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        background: '#f5f7fa',
        foreground: '#171a1d',
        card: {
          DEFAULT: '#ffffff',
          foreground: '#171a1d',
        },
        primary: {
          DEFAULT: '#0066ff',
          foreground: '#ffffff',
          hover: '#0052cc',
          light: 'rgba(0, 102, 255, 0.1)',
          subtle: '#e8f0fe',
        },
        secondary: {
          DEFAULT: '#f5f7fa',
          foreground: '#5e6c84',
        },
        muted: {
          DEFAULT: '#f5f7fa',
          foreground: '#8a92a5',
        },
        accent: {
          DEFAULT: '#0066ff',
          foreground: '#ffffff',
        },
        destructive: {
          DEFAULT: '#ff4d4f',
          foreground: '#ffffff',
        },
        success: '#00a854',
        warning: '#faad14',
        info: '#0066ff',
        border: '#e2e5ed',
        input: '#e2e5ed',
        ring: '#0066ff',
      },
      borderRadius: {
        DEFAULT: '8px',
        sm: '4px',
        md: '6px',
        lg: '8px',
      },
      boxShadow: {
        DEFAULT: '0 1px 3px rgba(0, 0, 0, 0.04)',
        sm: '0 1px 3px rgba(0, 0, 0, 0.04)',
        md: '0 4px 12px rgba(0, 0, 0, 0.08)',
        lg: '0 8px 24px rgba(0, 0, 0, 0.12)',
      },
    },
  },
  plugins: [],
}
