/** Escape text for safe use inside HTML strings (terminal output, markdown). */
export const esc = (s: unknown) =>
  String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!);

export const fmtDate = (d: string) =>
  new Date(d + 'T00:00:00').toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });

/** "12 minutes ago", "3 days ago", or a date (site) */
export const ago = (d: string) => {
  const s = (Date.now() - new Date(d).getTime()) / 1000;
  if (s < 90) return 'just now';
  const m = s / 60; if (m < 60) return Math.round(m) + ' minutes ago';
  const h = m / 60; if (h < 36) return Math.round(h) + ' hours ago';
  const dd = h / 24; if (dd < 45) return Math.round(dd) + ' days ago';
  return fmtDate(String(d).slice(0, 10));
};

/** same idea for a YYYY-MM-DD date (site) */
export const sinceDate = (d: string) => {
  const dd = (Date.now() - new Date(d + 'T12:00:00').getTime()) / 864e5;
  return dd < 1.5 ? 'today' : dd < 2.5 ? 'yesterday' : dd < 45 ? Math.round(dd) + ' days ago' : fmtDate(d);
};

/** terse version for the terminal: today, 3 days ago, 2 weeks ago, 4 months ago */
export const agoShort = (d: string) => {
  const t = (Date.now() - new Date(d).getTime()) / 864e5;
  if (t < 1) return 'today';
  if (t < 2) return 'yesterday';
  if (t < 14) return `${t | 0} days ago`;
  if (t < 60) return `${(t / 7) | 0} weeks ago`;
  if (t < 365) return `${(t / 30) | 0} months ago`;
  return `${(t / 365).toFixed(1)} years ago`;
};

export const localTime = (tz: string) =>
  new Date().toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit', timeZone: tz });

/** Levenshtein distance, for "did you mean" */
export function lev(a: string, b: string) {
  const d = Array.from({ length: a.length + 1 }, (_, i) => [i]);
  for (let j = 1; j <= b.length; j++) d[0][j] = j;
  for (let i = 1; i <= a.length; i++)
    for (let j = 1; j <= b.length; j++)
      d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
  return d[a.length][b.length];
}

export const prefersReducedMotion = () =>
  typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

export const store = {
  get(k: string) { try { return localStorage.getItem(k); } catch { return null; } },
  set(k: string, v: string) { try { localStorage.setItem(k, v); } catch { /* private mode */ } },
};

export const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
