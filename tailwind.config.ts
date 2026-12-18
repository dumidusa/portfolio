import type { Config } from 'tailwindcss';

/* Nord-based palette for the site. The terminal has its own themes (lib/shell/themes.ts). */
export default {
  content: ['./app/**/*.{ts,tsx}', './components/**/*.{ts,tsx}', './lib/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        night: '#2E3440', night2: '#3B4252', night3: '#434C5E',
        snow: '#ECEFF4', snow2: '#E5E9F0', line: '#D8DEE9',
        ink: '#2E3440', mute: '#4C566A', frost: '#88C0D0', steel: '#4C6A92', fog: '#A3ADBF',
      },
      fontFamily: {
        sans: ['var(--font-display)', 'system-ui', 'sans-serif'],
        mono: ['var(--font-mono)', 'ui-monospace', 'monospace'],
      },
    },
  },
  plugins: [],
} satisfies Config;
