'use client';
import { useCallback, useEffect, useRef, useState } from 'react';
import dynamic from 'next/dynamic';
import { CONFIG } from '@/lib/config';
import { prefersReducedMotion } from '@/lib/format';
import { loadLiveData, useData } from '@/lib/store';
import { nftUri } from '@/lib/data/nft';
import StartScreen from './StartScreen';
import Site, { type SiteView } from './Site';
import { CommandPalette, ProjectDrawer } from './Overlays';
import { SECTIONS } from './ui';

/* the terminal is only loaded when someone opens it */
const Terminal = dynamic(() => import('./terminal/Terminal'), { ssr: false, loading: () => <div className="fixed inset-0 bg-[#0b0d11]" /> });

type Route =
  | { kind: 'start' }
  | { kind: 'cli' }
  | { kind: 'site'; view: SiteView; section?: string; project?: string };

const SECTION_IDS = new Set(['home', ...SECTIONS.map((s) => s[0])]);

function parse(hash: string): Route {
  const h = decodeURIComponent(hash.replace(/^#/, ''));
  if (h === 'cli') return { kind: 'cli' };
  if (SECTION_IDS.has(h)) return { kind: 'site', view: { kind: 'home' }, section: h };
  if (h.startsWith('project-')) return { kind: 'site', view: { kind: 'home' }, project: h.slice(8) };
  if (h === 'blog') return { kind: 'site', view: { kind: 'blog' } };
  if (h.startsWith('post-')) return { kind: 'site', view: { kind: 'post', slug: h.slice(5) } };
  return { kind: 'start' };
}

/** one page, hash-routed: #start · #cli · #<section> · #project-<repo> · #blog · #post-<slug> */
export default function App() {
  const [route, setRoute] = useState<Route>({ kind: 'start' });
  const [ready, setReady] = useState(false);
  const [pal, setPal] = useState(false);
  const returnHash = useRef('projects');
  const { nftSvg, posts } = useData();

  useEffect(() => {
    const f = () => setRoute(parse(location.hash));
    f(); setReady(true);
    addEventListener('hashchange', f);
    loadLiveData();
    try { console.log('%c\n  you opened devtools. good.\n  the menu is not the whole site.\n  open the terminal and look at what is hidden.\n', 'color:#bf616a;font:12px monospace'); } catch {}
    return () => removeEventListener('hashchange', f);
  }, []);

  /* favicon = the on-chain avatar */
  useEffect(() => {
    let l = document.querySelector<HTMLLinkElement>('link[rel="icon"]');
    if (!l) { l = document.createElement('link'); l.rel = 'icon'; document.head.appendChild(l); }
    l.type = 'image/svg+xml'; l.href = nftUri(nftSvg);
  }, [nftSvg]);

  /* scroll, titles */
  useEffect(() => {
    const smooth = prefersReducedMotion() ? 'auto' : 'smooth';
    if (route.kind === 'cli') { document.title = `guest@${CONFIG.host}: ~`; return; }
    if (route.kind === 'start') { document.title = `${CONFIG.name}, ${CONFIG.role}`; return; }
    const v = route.view;
    if (v.kind === 'blog') { document.title = `Writing, ${CONFIG.name}`; scrollTo(0, 0); return; }
    if (v.kind === 'post') { const p = posts.find((x) => x.slug === v.slug); document.title = `${p ? p.title : 'Post'}, ${CONFIG.name}`; scrollTo(0, 0); return; }
    document.title = `${CONFIG.name}, ${CONFIG.role}`;
    if (route.section) {
      returnHash.current = route.section;
      const id = route.section;
      requestAnimationFrame(() => {
        if (id === 'home') scrollTo({ top: 0, behavior: smooth as ScrollBehavior });
        else document.getElementById(id)?.scrollIntoView({ behavior: smooth as ScrollBehavior });
      });
    }
  }, [route, posts]);

  /* Ctrl K and / open the palette on the site */
  useEffect(() => {
    if (route.kind !== 'site') return;
    const f = (e: KeyboardEvent) => {
      const typing = /INPUT|TEXTAREA|SELECT/.test((document.activeElement as HTMLElement)?.tagName || '');
      if ((e.key === 'k' || e.key === 'K') && (e.ctrlKey || e.metaKey)) { e.preventDefault(); setPal((p) => !p); }
      else if (e.key === '/' && !typing && !pal) { e.preventDefault(); setPal(true); }
    };
    addEventListener('keydown', f);
    return () => removeEventListener('keydown', f);
  }, [route.kind, pal]);

  const openProject = useCallback((n: string) => { location.hash = 'project-' + n; }, []);
  const closeProject = useCallback(() => {
    history.replaceState(null, '', '#' + returnHash.current);
    setRoute({ kind: 'site', view: { kind: 'home' } });
  }, []);

  if (!ready) return null;
  if (route.kind === 'start') return <StartScreen />;
  if (route.kind === 'cli') return <Terminal />;
  return (
    <>
      <Site view={route.view} onSearch={() => setPal(true)} openProject={openProject} />
      {route.project && <ProjectDrawer key={route.project} name={route.project} onClose={closeProject} />}
      {pal && <CommandPalette onClose={() => setPal(false)} />}
    </>
  );
}
