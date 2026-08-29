/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        zoya: {
          dark: '#090a0f',
          card: '#12141d',
          pink: '#ff2a85',
          purple: '#8b5cf6',
          cyan: '#00f0ff',
          glow: 'rgba(255, 42, 133, 0.4)'
        }
      },
      animation: {
        'pulse-slow': 'pulse 3s cubic-bezier(0.4, 0, 0.6, 1) infinite',
        'glow-pulse': 'glow 2s ease-in-out infinite alternate',
        'spin-slow': 'spin 12s linear infinite',
      },
      keyframes: {
        glow: {
          '0%': { boxShadow: '0 0 15px rgba(255, 42, 133, 0.3), 0 0 30px rgba(139, 92, 246, 0.2)' },
          '100%': { boxShadow: '0 0 35px rgba(255, 42, 133, 0.7), 0 0 70px rgba(0, 240, 255, 0.5)' },
        }
      }
    },
  },
  plugins: [],
}
