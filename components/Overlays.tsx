'use client';
import { useEffect, useMemo, useRef, useState } from 'react';
import { CONFIG } from '@/lib/config';
import { useData, useRepoResource } from '@/lib/store';
import { rawBase, blobBase } from '@/lib/github';
import { md } from '@/lib/markdown';
import { downloadResume } from '@/lib/resume';
import { B_LINE, Html, LangBar, SECTIONS } from './ui';
import { repoMeta } from './sections/Work';

/** #project-<name>: README and languages in a side panel */
export function ProjectDrawer({ name, onClose }: { name: string; onClose: () => void }) {
  const { repos } = useData();
  const r = repos.find((x) => x.name === name);
  const langs = useRepoResource('langs', r);
  const readme = useRepoResource('readme', r);
  const panel = useRef<HTMLElement>(null);
  const closeBtn = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    const prev = document.activeElement as HTMLElement | null;
    document.body.style.overflow = 'hidden';
    closeBtn.current?.focus({ preventScroll: true });
    return () => { document.body.style.overflow = ''; if (prev?.isConnected) prev.focus({ preventScroll: true }); };
  }, []);
  useEffect(() => { if (!r) onClose(); }, [r, onClose]);
  if (!r) return null;

  const onKey = (e: React.KeyboardEvent) => {
    if (e.key === 'Escape') onClose();
    if (e.key === 'Tab' && panel.current) {
      const f = [...panel.current.querySelectorAll<HTMLElement>('a[href],button')], first = f[0], last = f[f.length - 1];
      if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
    }
  };
  return (
    <div className="fixed inset-0 z-40" onKeyDown={onKey}>
      <div className="absolute inset-0 bg-night/40 fade-in" onClick={onClose} />
      <aside ref={panel} role="dialog" aria-modal="true" aria-labelledby="drawerTitle" className="absolute right-0 top-0 h-full w-full max-w-[720px] bg-snow shadow-2xl flex flex-col slide-in">
        <div className="flex items-center gap-3 h-16 px-5 md:px-8 border-b border-line shrink-0">
          <button ref={closeBtn} className="h-10 px-3 -ml-3 rounded-md hover:bg-snow2 text-[15px]" onClick={onClose}>Close</button>
          <span className="flex-1" />
          <a href={r.url} target="_blank" rel="noopener" className="h-10 px-4 inline-flex items-center rounded-md bg-night text-snow text-[14px] font-medium hover:bg-night2">Open on GitHub</a>
        </div>
        <div className="flex-1 overflow-y-auto px-5 md:px-8 py-8">
          <h2 id="drawerTitle" className="text-[clamp(28px,4vw,40px)] font-bold tracking-[-0.02em] leading-tight break-words">{r.name}</h2>
          <p className="mt-3 text-[18px] text-mute">{r.desc || 'No description yet.'}</p>
          <p className="mt-4 text-[14px] text-mute">{repoMeta(r)}</p>
          <LangBar map={langs} />
          {r.topics.length > 0 && <ul className="mt-4 flex flex-wrap gap-1.5">{r.topics.slice(0, 8).map((t) => <li key={t} className="h-7 px-2.5 inline-flex items-center rounded bg-snow2 text-[13px] text-mute">{t}</li>)}</ul>}
          {r.home && /^https:/.test(r.home) && <a className="mt-5 inline-flex text-steel underline" href={r.home} target="_blank" rel="noopener">Open the live site</a>}
          <div className="mt-10 pt-8 border-t border-line">
            {readme === undefined ? <p className="text-mute">Loading the README...</p>
              : readme ? <Html className="md text-[16px] leading-[1.7]" html={md(readme, rawBase(r), blobBase(r))} />
              : <><p className="text-mute">The README loads on the live site. You can read it on GitHub now.</p><a href={`${r.url}#readme`} target="_blank" rel="noopener" className={`mt-4 ${B_LINE} h-11`}>Read it on GitHub</a></>}
          </div>
        </div>
      </aside>
    </div>
  );
}

type PalItem = { k: string; l: string; sub?: string; go: () => void };

/** Ctrl K or /: jump to a section, project or post */
export function CommandPalette({ onClose }: { onClose: () => void }) {
  const { repos, posts } = useData();
  const [q, setQ] = useState('');
  const [sel, setSel] = useState(0);
  const list = useRef<HTMLUListElement>(null);
  const go = (h: string) => () => { location.hash = h; };

  const items = useMemo<PalItem[]>(() => [
    ...SECTIONS.map(([id, l]) => ({ k: 'Section', l, go: go(id) })),
    { k: 'Action', l: 'Open the terminal', go: go('cli') },
    { k: 'Action', l: 'Download resume', go: () => { downloadResume(); } },
    ...(CONFIG.email ? [{ k: 'Action', l: 'Copy email address', go: () => { navigator.clipboard?.writeText(CONFIG.email!); } }] : []),
    { k: 'Action', l: 'GitHub profile', go: () => { window.open(CONFIG.github, '_blank', 'noopener'); } },
    ...posts.map((p) => ({ k: 'Post', l: p.title, go: go('post-' + p.slug) })),
    ...repos.map((r) => ({ k: 'Project', l: r.name, sub: r.desc, go: go('project-' + r.name) })),
  ], [repos, posts]);

  const res = useMemo(() => {
    const s = q.toLowerCase().trim();
    if (!s) return items.slice(0, 12);
    return items.map((x) => {
      const l = x.l.toLowerCase(), t = (x.l + ' ' + (x.sub || '')).toLowerCase();
      return [l.startsWith(s) ? 3 : l.includes(s) ? 2 : t.includes(s) ? 1 : 0, x] as const;
    }).filter((x) => x[0]).sort((a, b) => b[0] - a[0]).slice(0, 14).map((x) => x[1]);
  }, [q, items]);

  useEffect(() => { list.current?.querySelector('[aria-selected="true"]')?.scrollIntoView({ block: 'nearest' }); }, [sel]);
  const pick = (i: number) => { const x = res[i]; if (!x) return; onClose(); x.go(); };
  const onKey = (e: React.KeyboardEvent) => {
    if (e.key === 'ArrowDown') { setSel(Math.min(res.length - 1, sel + 1)); e.preventDefault(); }
    else if (e.key === 'ArrowUp') { setSel(Math.max(0, sel - 1)); e.preventDefault(); }
    else if (e.key === 'Enter') pick(sel);
    else if (e.key === 'Escape') onClose();
  };
  return (
    <div className="fixed inset-0 z-50">
      <div className="absolute inset-0 bg-night/40" onClick={onClose} />
      <div role="dialog" aria-modal="true" aria-label="Search the site" className="relative mx-auto mt-[12vh] w-[calc(100%-32px)] max-w-[600px] rounded-lg bg-white shadow-2xl overflow-hidden">
        <input autoFocus value={q} onChange={(e) => { setQ(e.target.value); setSel(0); }} onKeyDown={onKey} type="text" placeholder="Jump to a section, project or post"
          className="w-full h-14 px-5 text-[17px] outline-none border-b border-line" role="combobox" aria-expanded="true" aria-controls="palList" aria-activedescendant={'po' + sel} autoComplete="off" />
        <ul ref={list} id="palList" role="listbox" className="max-h-[50vh] overflow-y-auto py-2">
          {res.length ? res.map((x, i) => (
            <li key={x.k + x.l} role="option" id={'po' + i} aria-selected={i === sel} onClick={() => pick(i)} onMouseMove={() => i !== sel && setSel(i)}
              className={`mx-2 px-3 py-2.5 rounded-md cursor-pointer flex items-baseline gap-3 ${i === sel ? 'bg-snow2' : ''}`}>
              <span className="text-[12px] text-mute w-16 shrink-0">{x.k}</span>
              <span className="min-w-0"><span className="block font-medium truncate">{x.l}</span>{x.sub && <span className="block text-[13px] text-mute truncate">{x.sub}</span>}</span>
            </li>
          )) : <li className="px-5 py-6 text-mute">Nothing found.</li>}
        </ul>
        <p className="px-5 py-2 border-t border-line text-[13px] text-mute">Up and down to move, Enter to open, Esc to close</p>
      </div>
    </div>
  );
}
