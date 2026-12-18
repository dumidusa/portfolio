import { CONFIG } from './config';
import { store } from './format';
import type { Repo } from './data/repos';

/** GitHub REST (and other JSON) with a 30-minute localStorage cache. Returns null on any failure. */
export async function gh<T = any>(path: string, { raw = false, ttl = 30 * 60e3 } = {}): Promise<T | null> {
  const key = 'gh:' + path;
  const c = store.get(key);
  if (c) { try { const j = JSON.parse(c); if (Date.now() - j.t < ttl) return j.v; } catch { /* stale */ } }
  const ctl = new AbortController();
  const t = setTimeout(() => ctl.abort(), 6000);
  try {
    const abs = path.startsWith('http');
    const r = await fetch(abs ? path : 'https://api.github.com' + path, { signal: ctl.signal, headers: abs ? {} : { Accept: 'application/vnd.github+json' } });
    if (!r.ok) return null;
    const v = raw ? await r.text() : await r.json();
    store.set(key, JSON.stringify({ t: Date.now(), v }));
    return v;
  } catch {
    return null;
  } finally {
    clearTimeout(t);
  }
}

export const rawBase = (r: Repo) => `https://raw.githubusercontent.com/${CONFIG.handle}/${r.name}/${r.branch || 'HEAD'}/`;
export const blobBase = (r: Repo) => `https://github.com/${CONFIG.handle}/${r.name}/blob/${r.branch || 'HEAD'}/`;

export async function fetchRepos(): Promise<Repo[] | null> {
  const j = await gh<any[]>(`/users/${CONFIG.handle}/repos?per_page=100&sort=pushed`);
  if (!Array.isArray(j) || !j.length) return null;
  return j
    .filter((x) => !x.fork && !x.private && !x.archived && !CONFIG.hide.includes(x.name) && !(x.topics || []).includes('portfolio-hide'))
    .sort((a, b) => String(b.pushed_at).localeCompare(String(a.pushed_at)))
    .map((x) => ({
      name: String(x.name),
      lang: x.language ? String(x.language) : null,
      pushed: String(x.pushed_at).slice(0, 10),
      pushedAt: String(x.pushed_at),
      desc: String(x.description || ''),
      url: /^https:\/\/github\.com\//.test(x.html_url) ? x.html_url : `${CONFIG.github}/${x.name}`,
      stars: +x.stargazers_count || 0,
      forks: +x.forks_count || 0,
      topics: Array.isArray(x.topics) ? x.topics.map(String) : [],
      home: /^https:\/\//.test(x.homepage || '') ? x.homepage : '',
      branch: x.default_branch ? String(x.default_branch) : null,
    }));
}

export async function fetchReadme(r: Repo): Promise<string | null> {
  const j = await gh<any>(`/repos/${CONFIG.handle}/${r.name}/readme`);
  if (!j || !j.content) return null;
  try { return new TextDecoder().decode(Uint8Array.from(atob(j.content.replace(/\n/g, '')), (c) => c.charCodeAt(0))); } catch { return null; }
}

export async function fetchLangs(r: Repo): Promise<Record<string, number> | null> {
  const j = await gh<any>(`/repos/${CONFIG.handle}/${r.name}/languages`);
  return j && typeof j === 'object' && !j.message ? j : null;
}

export type Commit = { sha: string; msg: string; date: string; url: string };
export async function fetchCommits(r: Repo): Promise<Commit[] | null> {
  const j = await gh<any[]>(`/repos/${CONFIG.handle}/${r.name}/commits?per_page=100`);
  if (!Array.isArray(j)) return null;
  return j
    .map((c) => ({
      sha: String(c.sha || '').slice(0, 7),
      msg: String((c.commit && c.commit.message) || '').split('\n')[0].slice(0, 120),
      date: String((c.commit && c.commit.author && c.commit.author.date) || ''),
      url: /^https:\/\/github\.com\//.test(c.html_url || '') ? c.html_url : '',
    }))
    .filter((c) => c.date);
}

/** commits per week for the last N weeks, oldest first */
export function weeklyCommits(cs: Commit[], weeks = 26) {
  const now = Date.now(), wk = new Array(weeks).fill(0);
  cs.forEach((c) => { const i = weeks - 1 - Math.floor((now - new Date(c.date).getTime()) / (7 * 864e5)); if (i >= 0 && i < weeks) wk[i]++; });
  return wk as number[];
}
