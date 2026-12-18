import { store } from '../format';

export type Palette = Record<'base' | 'mantle' | 'crust' | 's0' | 's1' | 's2' | 'ov' | 'sub' | 'text' | 'mauve' | 'blue' | 'sapph' | 'teal' | 'green' | 'yellow' | 'peach' | 'red' | 'pink' | 'lav', string> & { name: string };

export const PAL: Record<string, Palette> = {
  archbox: { name: 'archbox', base: '#0f1217', mantle: '#12151b', crust: '#0b0d11', s0: '#242a35', s1: '#2f3644', s2: '#3e4657', ov: '#6c7486', sub: '#9ba3b2', text: '#c9cdd6', mauve: '#7fd1b9', blue: '#b4a4e6', sapph: '#8ec5e0', teal: '#7fd1b9', green: '#a3d9a5', yellow: '#e8cf8a', peach: '#e8a87c', red: '#e07a8b', pink: '#d6a2c9', lav: '#b4a4e6' },
  mocha: { name: 'Catppuccin Mocha', base: '#1e1e2e', mantle: '#181825', crust: '#11111b', s0: '#313244', s1: '#45475a', s2: '#585b70', ov: '#6c7086', sub: '#a6adc8', text: '#cdd6f4', mauve: '#cba6f7', blue: '#89b4fa', sapph: '#74c7ec', teal: '#94e2d5', green: '#a6e3a1', yellow: '#f9e2af', peach: '#fab387', red: '#f38ba8', pink: '#f5c2e7', lav: '#b4befe' },
  tokyo: { name: 'Tokyo Night', base: '#1a1b26', mantle: '#16161e', crust: '#101014', s0: '#292e42', s1: '#3b4261', s2: '#414868', ov: '#565f89', sub: '#a9b1d6', text: '#c0caf5', mauve: '#bb9af7', blue: '#7aa2f7', sapph: '#7dcfff', teal: '#73daca', green: '#9ece6a', yellow: '#e0af68', peach: '#ff9e64', red: '#f7768e', pink: '#c099ff', lav: '#b4f9f8' },
  gruvbox: { name: 'Gruvbox Dark', base: '#282828', mantle: '#1d2021', crust: '#151718', s0: '#3c3836', s1: '#504945', s2: '#665c54', ov: '#7c6f64', sub: '#bdae93', text: '#ebdbb2', mauve: '#fabd2f', blue: '#83a598', sapph: '#83a598', teal: '#8ec07c', green: '#b8bb26', yellow: '#fabd2f', peach: '#fe8019', red: '#fb4934', pink: '#d3869b', lav: '#d3869b' },
  nord: { name: 'Nord', base: '#2e3440', mantle: '#272c36', crust: '#21252d', s0: '#3b4252', s1: '#434c5e', s2: '#4c566a', ov: '#616e88', sub: '#d8dee9', text: '#eceff4', mauve: '#88c0d0', blue: '#81a1c1', sapph: '#88c0d0', teal: '#8fbcbb', green: '#a3be8c', yellow: '#ebcb8b', peach: '#d08770', red: '#bf616a', pink: '#b48ead', lav: '#b48ead' },
};

/** crimson palette of the hidden ghost session (not listed in `theme`) */
export const GHOST_PAL: Omit<Palette, 'name'> = { base: '#0a0607', mantle: '#0d0708', crust: '#060304', s0: '#2a1316', s1: '#3a181d', s2: '#4d1e25', ov: '#7d4c54', sub: '#b38c92', text: '#e8d6d8', mauve: '#ff3b5c', blue: '#ff8fa3', sapph: '#ff6b81', teal: '#ff3b5c', green: '#39ff88', yellow: '#ffb86b', peach: '#ff7a59', red: '#ff2a4f', pink: '#ff8fab', lav: '#ff8fa3' };

let current = 'archbox';
let target: HTMLElement | null = null;

export const currentTheme = () => current;
export const themeColor = (k: keyof Palette) => (PAL[current] as any)[k] as string;

function paint(p: Partial<Palette>) {
  if (!target) return;
  for (const k in p) if (k !== 'name') target.style.setProperty('--' + k, (p as any)[k]);
}

/** the terminal root registers itself; colours are CSS variables on it */
export function attachTheme(el: HTMLElement | null) {
  target = el;
  const saved = store.get('pal');
  if (saved && PAL[saved]) current = saved;
  paint(PAL[current]);
}

export function applyTheme(n: string) {
  if (!PAL[n]) return false;
  current = n;
  paint(PAL[n]);
  store.set('pal', n);
  return true;
}

export const paintGhost = (on: boolean) => paint(on ? GHOST_PAL : PAL[current]);
