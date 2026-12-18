'use client';
import { useEffect, useState, useSyncExternalStore } from 'react';
import { CONFIG } from './config';
import { gh, fetchRepos, fetchReadme, fetchLangs, fetchCommits, type Commit } from './github';
import { frontmatter } from './markdown';
import { SNAPSHOT_REPOS, type Repo } from './data/repos';
import { SAMPLE_POSTS, type Post } from './data/posts';
import { snapshotContributions, type Contributions } from './data/contributions';
import { NFT_SVG, readNftFromChain } from './data/nft';

/**
 * One store for everything that can load live: the site and the terminal read the same data.
 * It starts from saved copies, so the page works offline and in previews, then upgrades in place.
 */
export type Data = {
  repos: Repo[];
  repoSource: 'snapshot' | 'live';
  events: any[] | null;
  posts: Post[];
  postSource: 'sample' | 'live';
  contrib: Contributions;
  nftSvg: string;
  nftLive: boolean;
};

let state: Data = {
  repos: SNAPSHOT_REPOS,
  repoSource: 'snapshot',
  events: null,
  posts: [...SAMPLE_POSTS].sort((a, b) => b.date.localeCompare(a.date)),
  postSource: 'sample',
  contrib: snapshotContributions(),
  nftSvg: NFT_SVG,
  nftLive: false,
};
const subs = new Set<() => void>();
const set = (patch: Partial<Data>) => { state = { ...state, ...patch }; subs.forEach((f) => f()); };
export const getData = () => state;
export const subscribe = (f: () => void) => { subs.add(f); return () => { subs.delete(f); }; };

/** React: the whole data object, re-rendering when anything loads */
export const useData = () => useSyncExternalStore(subscribe, getData, getData);

let started = false;
/** Start every live load once. Safe to call from several components. */
export function loadLiveData() {
  if (started || typeof window === 'undefined') return;
  started = true;
  fetchRepos().then((repos) => { if (repos) set({ repos, repoSource: 'live' }); });
  gh<any[]>(`/users/${CONFIG.handle}/events/public?per_page=100`, { ttl: 10 * 60e3 }).then((j) => { if (Array.isArray(j)) set({ events: j }); });
  loadPosts();
  loadContributions();
  readNftFromChain().then((svg) => { if (svg) set({ nftSvg: svg, nftLive: true }); });
}

async function loadPosts() {
  const list = await gh<any[]>(`/repos/${CONFIG.blogRepo}/contents/posts`);
  if (!Array.isArray(list)) return;
  const files = list.filter((f) => f.type === 'file' && /\.md$/i.test(f.name)).slice(0, 40);
  const posts = (await Promise.all(files.map(async (f): Promise<Post | null> => {
    const txt = await gh<string>(f.download_url, { raw: true });
    if (!txt) return null;
    const { meta, body } = frontmatter(txt);
    if (String(meta.draft) === 'true') return null;
    const slug = f.name.replace(/\.md$/i, '').replace(/^\d{4}-\d{2}-\d{2}-/, '');
    const date = (meta.date || (f.name.match(/^\d{4}-\d{2}-\d{2}/) || [''])[0] || '2026-01-01').slice(0, 10);
    return {
      slug, title: meta.title || slug.replace(/-/g, ' '), date,
      summary: meta.summary || '',
      tags: (meta.tags || '').replace(/[[\]]/g, '').split(',').map((x) => x.trim()).filter(Boolean),
      mins: Math.max(1, Math.round(body.split(/\s+/).length / 220)), md: body,
      url: /^https:\/\//.test(meta.url || '') ? meta.url : '', cover: /^https:\/\//.test(meta.cover || '') ? meta.cover : '',
      src: f.html_url,
    };
  }))).filter(Boolean) as Post[];
  if (posts.length) set({ posts: posts.sort((a, b) => b.date.localeCompare(a.date)), postSource: 'live' });
}

async function loadContributions() {
  const j = await gh<any>(`https://github-contributions-api.jogruber.de/v4/${CONFIG.handle}?y=last`);
  if (!j || !Array.isArray(j.contributions) || !j.contributions.length) return;
  const today = new Date().toISOString().slice(0, 10);
  const days = j.contributions.filter((c: any) => c.date <= today).map((c: any) => ({ date: String(c.date).slice(0, 10), count: +c.count || 0, level: +c.level || 0 }));
  set({ contrib: { days, total: (j.total && +j.total.lastYear) || days.reduce((a: number, b: any) => a + b.count, 0), live: true } });
}

/* ---------- per-repo resources (README, languages, commits), cached in memory ---------- */
const caches = {
  readme: new Map<string, Promise<string | null>>(),
  langs: new Map<string, Promise<Record<string, number> | null>>(),
  commits: new Map<string, Promise<Commit[] | null>>(),
};
const fetchers = { readme: fetchReadme, langs: fetchLangs, commits: fetchCommits };
type Kind = keyof typeof caches;
type Res<K extends Kind> = Awaited<ReturnType<(typeof fetchers)[K]>>;

export function loadRepoResource<K extends Kind>(kind: K, r: Repo): Promise<Res<K>> {
  const c = caches[kind] as Map<string, Promise<any>>;
  if (!c.has(r.name)) c.set(r.name, (fetchers[kind] as any)(r));
  return c.get(r.name)!;
}

/** React: a README / languages / commits for one repo. undefined while loading, null if unavailable. */
export function useRepoResource<K extends Kind>(kind: K, r: Repo | undefined): Res<K> | null | undefined {
  const [v, setV] = useState<Res<K> | null | undefined>(undefined);
  useEffect(() => {
    if (!r) return;
    let alive = true;
    setV(undefined);
    loadRepoResource(kind, r).then((x) => { if (alive) setV(x); });
    return () => { alive = false; };
  }, [kind, r?.name]); // eslint-disable-line react-hooks/exhaustive-deps
  return v;
}

/** Selected work: repos with the featured topic, else the newest repos that have a description. */
export const featured = (repos: Repo[]) => {
  const pinned = repos.filter((r) => r.topics.includes(CONFIG.featuredTopic));
  return (pinned.length ? pinned : repos.filter((r) => r.desc)).slice(0, 4);
};

export function langStats(repos: Repo[]) {
  const m: Record<string, number> = {};
  repos.forEach((r) => { if (r.lang) m[r.lang] = (m[r.lang] || 0) + 1; });
  const t = Object.values(m).reduce((a, b) => a + b, 0) || 1;
  return Object.entries(m).sort((a, b) => b[1] - a[1]).map(([l, n]) => ({ l, n, p: (n / t) * 100 }));
}
