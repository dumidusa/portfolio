'use client';
import { CONFIG } from '@/lib/config';
import { ago, sinceDate } from '@/lib/format';
import { featured, useData, useRepoResource } from '@/lib/store';
import { weeklyCommits, rawBase, blobBase, type Commit } from '@/lib/github';
import { md, firstImage } from '@/lib/markdown';
import type { Repo } from '@/lib/data/repos';
import { B_INK, B_LINE, Eyebrow, Html, LangBar, W } from '../ui';

export const repoMeta = (r: Repo) =>
  [r.lang, 'updated ' + (r.pushedAt ? ago(r.pushedAt) : sinceDate(r.pushed)), r.stars ? r.stars + (r.stars === 1 ? ' star' : ' stars') : null].filter(Boolean).join(', ');

/** 26 weeks of commits as a bar strip, plus the latest commit */
export function CommitStrip({ cs, r }: { cs: Commit[]; r: Repo }) {
  const wk = weeklyCommits(cs), mx = Math.max(1, ...wk), c = cs[0];
  return (
    <div className="mt-5 rounded-md border border-line bg-white p-3 font-mono text-[12px] text-mute">
      <div className="flex items-end gap-[3px] h-8" role="img" aria-label="commits per week, last 26 weeks">
        {wk.map((v, i) => <span key={i} className={`flex-1 rounded-[1px] ${v ? 'bg-steel' : 'bg-snow2'}`} style={{ height: `${v ? Math.max(15, (v / mx) * 100) : 10}%` }} />)}
      </div>
      <div className="mt-2 flex flex-wrap gap-x-3 gap-y-1">
        <span className="text-[#4F8A5B]">●</span><span>{r.branch || 'main'}</span>
        {c.url ? <a className="text-steel hover:underline" href={c.url} target="_blank" rel="noopener">{c.sha}</a> : <span>{c.sha}</span>}
        <span className="text-ink truncate max-w-[32ch]">{c.msg}</span><span>{ago(c.date)}</span>
        <span className="ml-auto">{cs.length}{cs.length >= 100 ? '+' : ''} commits</span>
      </div>
    </div>
  );
}

function Preview({ r }: { r: Repo }) {
  const readme = useRepoResource('readme', r);
  if (readme) {
    const img = firstImage(readme, rawBase(r));
    if (img) return <img src={img} alt="" className="w-full h-full object-cover object-top" loading="lazy" onError={(e) => e.currentTarget.remove()} />;
    return <Html className="md fade-b h-full px-7 py-6 text-[14px] leading-relaxed pointer-events-none" html={md(readme.slice(0, 2400), rawBase(r), blobBase(r))} />;
  }
  return (
    <div className="h-full flex flex-col justify-between p-7 bg-[linear-gradient(180deg,#fff,#F3F5F8)]">
      <span className="text-[13px] text-mute">{r.lang || 'Project'}</span>
      <span className="block text-[clamp(28px,3.4vw,44px)] font-bold tracking-[-0.02em] leading-[1.05] text-ink/90 break-words">{r.name}</span>
      <span className="text-[14px] text-mute">README preview loads on the live site</span>
    </div>
  );
}

function Case({ r, i, openProject }: { r: Repo; i: number; openProject: (n: string) => void }) {
  const langs = useRepoResource('langs', r);
  const commits = useRepoResource('commits', r);
  const topics = r.topics.filter((t) => t !== CONFIG.featuredTopic);
  return (
    <article className="grid md:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)] gap-8 md:gap-14 py-12 border-t border-line first:border-t-0 first:pt-0 items-center">
      <div className={i % 2 ? 'md:order-2' : ''}>
        <h3 className="text-[clamp(26px,3vw,36px)] font-bold tracking-[-0.015em] leading-tight break-words">{r.name}</h3>
        <p className="mt-3 text-[17px] leading-relaxed text-mute">{r.desc}</p>
        <p className="mt-4 text-[14px] text-mute">{repoMeta(r)}</p>
        <LangBar map={langs} />
        {commits && commits.length > 0 && <CommitStrip cs={commits} r={r} />}
        {topics.length > 0 && (
          <ul className="mt-4 flex flex-wrap gap-1.5">{topics.slice(0, 6).map((t) => <li key={t} className="h-7 px-2.5 inline-flex items-center rounded bg-snow2 text-[13px] text-mute">{t}</li>)}</ul>
        )}
        <div className="mt-7 flex flex-wrap gap-3">
          <button className={`${B_INK} h-11 px-5`} onClick={() => openProject(r.name)}>Read the case</button>
          <a href={r.url} target="_blank" rel="noopener" className={`${B_LINE} h-11 px-5`}>View code</a>
          {r.home && /^https:/.test(r.home) && <a href={r.home} target="_blank" rel="noopener" className={`${B_LINE} h-11 px-5`}>Live site</a>}
        </div>
      </div>
      <button className="group block text-left rounded-xl border border-line bg-white overflow-hidden hover:border-fog transition-colors" aria-label={`Open ${r.name}`} onClick={() => openProject(r.name)}>
        <div className="h-[260px] md:h-[320px] overflow-hidden"><Preview r={r} /></div>
      </button>
    </article>
  );
}

export default function Work({ openProject }: { openProject: (n: string) => void }) {
  const { repos } = useData();
  const list = featured(repos);
  const pinned = repos.some((r) => r.topics.includes(CONFIG.featuredTopic));
  return (
    <section id="work" className="border-t border-line scroll-mt-16">
      <div className={`${W} py-20 md:py-28`}>
        <div className="max-w-[60ch]">
          <Eyebrow id="work" />
          <h2 className="text-[clamp(32px,4vw,48px)] font-bold tracking-[-0.02em] leading-[1.05]">Selected work</h2>
          <p className="mt-3 text-[17px] text-mute">{pinned ? 'Projects I pinned on GitHub.' : 'My most recent projects, picked from GitHub automatically, so this list stays current.'}</p>
        </div>
        <div className="mt-12">{list.map((r, i) => <Case key={r.name} r={r} i={i} openProject={openProject} />)}</div>
      </div>
    </section>
  );
}
