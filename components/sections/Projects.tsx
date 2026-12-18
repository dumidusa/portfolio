'use client';
import { useEffect, useMemo, useState } from 'react';
import { ago, prefersReducedMotion, sinceDate } from '@/lib/format';
import { useData } from '@/lib/store';
import { SNAPSHOT_DATE, type Repo } from '@/lib/data/repos';
import { B_LINE, Eyebrow, W } from '../ui';

const LANE_COL: Record<string, string> = { Go: '#5E81AC', TypeScript: '#88C0D0', JavaScript: '#D08770', Shell: '#A3BE8C', Python: '#B48EAD', Solidity: '#C9A227', Rust: '#BF616A', HTML: '#8FBCBB', CSS: '#81A1C1' };

function useSmall() {
  const [sm, setSm] = useState(false);
  useEffect(() => { const f = () => setSm(innerWidth < 640); f(); addEventListener('resize', f); return () => removeEventListener('resize', f); }, []);
  return sm;
}

/** repos drawn as a git graph: one lane per top language, merging into main */
function GitGraph({ list, head, openProject }: { list: Repo[]; head: boolean; openProject: (n: string) => void }) {
  const sm = useSmall();
  const cnt: Record<string, number> = {};
  list.forEach((r) => { if (r.lang) cnt[r.lang] = (cnt[r.lang] || 0) + 1; });
  const lanes = Object.entries(cnt).sort((a, b) => b[1] - a[1]).slice(0, sm ? 3 : 5).map((x) => x[0]);
  const laneOf = (r: Repo) => { const i = lanes.indexOf(r.lang || ''); return i < 0 ? 0 : i + 1; };
  const nL = lanes.length + 1, LW = sm ? 14 : 22, GW = nL * LW + 6;
  const col = (k: number) => (k === 0 ? '#7B8496' : LANE_COL[lanes[k - 1]] || '#4C6A92');
  const X = (k: number) => k * LW + LW / 2 + 2;
  const idx = list.map(laneOf), first: Record<number, number> = {}, last: Record<number, number> = {};
  idx.forEach((l, i) => { if (first[l] == null) first[l] = i; last[l] = i; });
  const Seg = ({ k, top, style }: { k: number; top: string; style: React.CSSProperties }) => (
    <span className={`absolute w-[2px] ${top}`} style={{ left: X(k) - 1, background: col(k), ...style }} />
  );
  return (
    <>
      <div className="mt-6 flex flex-wrap gap-x-5 gap-y-2 font-mono text-[12.5px] text-mute">
        <span className="inline-flex items-center gap-1.5"><i className="inline-block w-2.5 h-2.5 rounded-full" style={{ background: col(0) }} />main · other</span>
        {lanes.map((l, k) => <span key={l} className="inline-flex items-center gap-1.5"><i className="inline-block w-2.5 h-2.5 rounded-full" style={{ background: col(k + 1) }} />{l.toLowerCase()}</span>)}
      </div>
      <ul className="mt-4 border-t border-line">
        {list.map((r, i) => {
          const l = idx[i], isHead = head && i === 0;
          const segs: React.ReactNode[] = [];
          for (let k = 0; k < nL; k++) {
            if (k === 0) { segs.push(<Seg key={k} k={0} top="top-0" style={i === list.length - 1 ? { height: 22 } : { bottom: 0 }} />); continue; }
            if (first[k] == null) continue;
            if (i > first[k] && i < last[k]) segs.push(<Seg key={k} k={k} top="top-0" style={{ bottom: 0 }} />);
            else if (i === first[k] && i < last[k]) segs.push(<Seg key={k} k={k} top="top-[22px]" style={{ bottom: 0 }} />);
            else if (i === last[k] && i > first[k]) segs.push(<Seg key={k} k={k} top="top-0" style={{ height: 22 }} />);
          }
          const a = X(l), b = X(0);
          const paths = l > 0 ? [i === first[l] && `M${a} 22 C${a} 8 ${b} 14 ${b} 0`, i === last[l] && `M${a} 22 C${a} 36 ${b} 30 ${b} 44`].filter(Boolean) as string[] : [];
          const dec: React.ReactNode[] = [];
          if (isHead) dec.push(<span key="h" className="text-steel">HEAD → {r.branch || 'main'}</span>);
          if (r.lang) dec.push(<span key="l" style={{ color: col(l) }}>{r.lang.toLowerCase()}</span>);
          if (r.stars) dec.push(<span key="s">★ {r.stars}</span>);
          return (
            <li key={r.name} className="border-b border-line">
              <button className="group w-full text-left flex gap-3 md:gap-4 pr-3 rounded-md hover:bg-white transition-colors" onClick={() => openProject(r.name)}>
                <span className="relative shrink-0 self-stretch" style={{ width: GW }} aria-hidden="true">
                  {segs}
                  {paths.length > 0 && (
                    <svg className="absolute top-0 left-0 overflow-visible" width={GW} height={44} fill="none" stroke={col(l)} strokeWidth={2} aria-hidden="true">{paths.map((d) => <path key={d} d={d} />)}</svg>
                  )}
                  <span className="absolute w-[12px] h-[12px] rounded-full border-2" style={{ left: X(l) - 6, top: 16, borderColor: col(l), background: isHead ? col(l) : '#ECEFF4' }} />
                </span>
                <span className="flex-1 min-w-0 grid md:grid-cols-[minmax(0,1fr)_8rem] gap-x-6 gap-y-1 py-3.5">
                  <span className="min-w-0">
                    <span className="font-semibold text-[16px] break-all group-hover:text-steel">{r.name}</span>
                    {dec.length > 0 && <> <span className="font-mono text-[12.5px] text-mute">({dec.flatMap((d, j) => (j ? [', ', d] : [d]))})</span></>}
                  </span>
                  <span className="md:row-span-2 md:text-right font-mono text-[12.5px] text-mute md:pt-1">{r.pushedAt ? ago(r.pushedAt) : sinceDate(r.pushed)}</span>
                  <span className={`text-[15px] ${r.desc ? 'text-mute' : 'text-fog'}`}>{r.desc || 'No description yet'}</span>
                </span>
              </button>
            </li>
          );
        })}
      </ul>
    </>
  );
}

function ListView({ list, openProject }: { list: Repo[]; openProject: (n: string) => void }) {
  return (
    <ul className="mt-4 border-t border-line">
      {list.map((r) => (
        <li key={r.name} className="border-b border-line">
          <button className="group w-full text-left grid grid-cols-[minmax(0,1fr)_auto] md:grid-cols-[minmax(0,16rem)_minmax(0,1fr)_7rem_7.5rem] gap-x-6 gap-y-1 py-5 px-3 -mx-3 rounded-md hover:bg-white transition-colors" onClick={() => openProject(r.name)}>
            <span className="font-semibold text-[16px] break-all group-hover:text-steel">{r.name}</span>
            <span className={`order-3 md:order-none col-span-2 md:col-span-1 text-[15px] ${r.desc ? 'text-mute' : 'text-fog'}`}>{r.desc || 'No description yet'}</span>
            <span className="hidden md:block text-[14px] text-mute">{r.lang || ''}</span>
            <span className="text-[14px] text-mute text-right">{r.pushedAt ? ago(r.pushedAt) : sinceDate(r.pushed)}</span>
          </button>
        </li>
      ))}
    </ul>
  );
}

export default function Projects({ openProject }: { openProject: (n: string) => void }) {
  const { repos, repoSource } = useData();
  const [q, setQ] = useState('');
  const [lang, setLang] = useState('all');
  const [sort, setSort] = useState('new');
  const [all, setAll] = useState(false);
  const [view, setView] = useState<'graph' | 'list'>('graph');

  const counts = useMemo(() => { const c: Record<string, number> = {}; repos.forEach((r) => { if (r.lang) c[r.lang] = (c[r.lang] || 0) + 1; }); return c; }, [repos]);
  const langs = Object.entries(counts).sort((a, b) => b[1] - a[1]).map((x) => x[0]);
  const ql = q.trim().toLowerCase();
  let list = repos.filter((r) => (lang === 'all' || r.lang === lang) && (!ql || (r.name + ' ' + r.desc + ' ' + r.topics.join(' ')).toLowerCase().includes(ql)));
  if (sort === 'az') list = [...list].sort((a, b) => a.name.localeCompare(b.name, undefined, { sensitivity: 'base' }));
  if (sort === 'stars') list = [...list].sort((a, b) => b.stars - a.stars);
  const filtered = !!ql || lang !== 'all';
  const shown = all || filtered ? list : list.slice(0, 10);

  return (
    <section id="projects" className="border-t border-line scroll-mt-16">
      <div className={`${W} py-20 md:py-28`}>
        <div className="flex flex-wrap items-end justify-between gap-4"><div>
          <Eyebrow id="projects" />
          <h2 className="text-[clamp(32px,4vw,48px)] font-bold tracking-[-0.02em] leading-[1.05]">All projects</h2>
          <p className="mt-3 text-[17px] text-mute">Every public repo, {repoSource === 'live' ? 'loaded live from GitHub' : 'from a saved copy of ' + SNAPSHOT_DATE + '. The live site loads them from GitHub'}. New repos show up here by themselves.</p>
        </div></div>
        <div className="mt-10 flex flex-col md:flex-row gap-3 md:items-center">
          <label className="md:w-80"><span className="sr-only">Search projects</span>
            <input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search projects" className="w-full h-11 px-4 rounded-md border border-line bg-white placeholder:text-fog focus:border-steel outline-none" />
          </label>
          <div className="flex gap-1.5 overflow-x-auto md:flex-1 pb-1 md:pb-0" role="group" aria-label="Filter by language">
            {['all', ...langs].map((l) => (
              <button key={l} aria-pressed={lang === l} onClick={() => setLang(l)} className={`shrink-0 h-9 px-3.5 rounded-full text-[14px] border transition-colors ${lang === l ? 'bg-night text-snow border-night' : 'border-line bg-white text-mute hover:text-ink'}`}>
                {l === 'all' ? 'All' : l} <span className="text-fog">{l === 'all' ? repos.length : counts[l]}</span>
              </button>
            ))}
          </div>
          <div role="group" aria-label="View" className="flex shrink-0 rounded-md border border-line bg-white p-1 font-mono text-[13px]">
            {(['graph', 'list'] as const).map((v) => (
              <button key={v} aria-pressed={view === v} onClick={() => setView(v)} className={'h-9 px-3 rounded ' + (view === v ? 'bg-night text-snow' : 'text-mute hover:text-ink')}>{v === 'graph' ? 'git log --graph' : 'ls -l'}</button>
            ))}
          </div>
          <label className="flex items-center gap-2 text-[14px] text-mute shrink-0">Sort
            <select value={sort} onChange={(e) => setSort(e.target.value)} className="h-11 px-3 rounded-md border border-line bg-white text-ink">
              <option value="new">Recently updated</option><option value="az">Name</option><option value="stars">Stars</option>
            </select>
          </label>
        </div>
        {view === 'graph'
          ? <GitGraph list={shown} head={sort === 'new' && !ql && lang === 'all'} openProject={openProject} />
          : <ListView list={shown} openProject={openProject} />}
        {!filtered && list.length > 10 && (
          <div className="mt-6 flex justify-center">
            <button className={`${B_LINE} h-11`} onClick={() => {
              setAll(!all);
              if (all) document.getElementById('projects')?.scrollIntoView({ behavior: prefersReducedMotion() ? 'auto' : 'smooth' });
            }}>{all ? 'Show fewer' : `Show all ${list.length} projects`}</button>
          </div>
        )}
        {list.length === 0 && (
          <p className="py-16 text-center text-mute">No project matches that. <button className="text-steel underline" onClick={() => { setQ(''); setLang('all'); }}>Clear the search</button></p>
        )}
      </div>
    </section>
  );
}
