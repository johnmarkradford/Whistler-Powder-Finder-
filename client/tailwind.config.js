/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      fontFamily: {
        oswald: ['Oswald', 'sans-serif'],
        mono: ['"Space Mono"', 'monospace'],
        barlow: ['Barlow', 'sans-serif'],
      },
      colors: {
        'bg-deep': '#04080f',
        'bg-panel': '#080e1c',
        'bg-dark': '#050c1a',
        border: '#0f2040',
        'accent-w': '#38bdf8',
        'accent-b': '#a78bfa',
        'text-primary': '#f1f5f9',
        'text-muted': '#94a3b8',
        'text-dim': '#475569',
        'text-ghost': '#334155',
        'wind-load': '#0ea5e9',
        'wind-scour': '#a0714a',
        'slab-risk': '#ef4444',
      },
    },
  },
  plugins: [],
}
