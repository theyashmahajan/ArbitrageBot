/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  darkMode: 'class',
  theme: {
    extend: {
      colors: {
        bg: {
          darkest: '#080b11',
          dark: '#0d111a',
          card: '#131826',
          hover: '#1a2236',
          border: 'rgba(255, 255, 255, 0.08)'
        },
        profit: {
          DEFAULT: '#10b981',
          glow: 'rgba(16, 185, 129, 0.25)',
          deep: '#059669',
          light: '#34d399',
          dark: '#064e3b'
        },
        loss: {
          DEFAULT: '#ef4444',
          glow: 'rgba(239, 68, 68, 0.25)',
          deep: '#dc2626',
          light: '#f87171',
          dark: '#7f1d1d'
        },
        accent: {
          cyan: '#06b6d4',
          amber: '#f59e0b',
          purple: '#8b5cf6',
          blue: '#3b82f6'
        }
      },
      fontFamily: {
        mono: ['"JetBrains Mono"', 'Menlo', 'Monaco', 'Consolas', 'monospace'],
        sans: ['Inter', '-apple-system', 'BlinkMacSystemFont', 'Segoe UI', 'Roboto', 'sans-serif'],
      }
    },
  },
  plugins: [],
}
