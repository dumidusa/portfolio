'use client';
import { CONFIG } from '@/lib/config';
import { ago, sinceDate } from '@/lib/format';
import { useData } from '@/lib/store';
import { EXPERIENCE, SKILL_GROUPS } from '@/lib/data/profile';
import { B_LINE, Eyebrow, W } from '../ui';
import { useResume } from '../useResume';

type Item = { repo: string; own: boolean; text: string; at: string | null; pushed?: string; full: string; kind?: string; n?: number; day?: string };

/** the public GitHub event feed, merged so a day of pushes reads as one line */
function activityItems(events: any[] | null, repos: { name: string; pushed: string }[]): [Item[], string] {
  if (!events) return [repos.slice(0, 7).map((r) => ({ repo: r.name, own: true, text: 'Updated', at: null, pushed: r.pushed, full: CONFIG.handle + '/' + r.name })), 'From the saved copy. The live site shows real activity.'];
  const merged: Item[] = [];
  for (const e of events) {
    const repo = e.repo.name.split('/')[1], own = e.repo.name.split('/')[0].toLowerCase() === CONFIG.handle.toLowerCase();
    let text: string | null = null;
    if (e.type === 'PushEvent') {
      const n = e.payload.size || (e.payload.commits || []).length || 1, last = merged[merged.length - 1], day = e.created_at.slice(0, 10);
      if (last && last.kind === 'push' && last.repo === repo && last.day === day) { last.n! += n; last.text = `Pushed ${last.n} commits to`; continue; }
      merged.push({ kind: 'push', repo, own, n, day, text: `Pushed ${n} commit${n > 1 ? 's' : ''} to`, at: e.created_at, full: e.repo.name });
      continue;
    }
    if (e.type === 'CreateEvent') text = e.payload.ref_type === 'repository' ? 'Created' : e.payload.ref_type === 'tag' ? 'Tagged a release in' : 'Opened a branch in';
    else if (e.type === 'PullRequestEvent') text = (e.payload.action === 'closed' && e.payload.pull_request?.merged ? 'Merged' : e.payload.action === 'opened' ? 'Opened' : 'Updated') + ' a pull request in';
    else if (e.type === 'ReleaseEvent') text = 'Released a version of';
    else if (e.type === 'WatchEvent') text = 'Starred';
    else if (e.type === 'IssuesEvent') text = (e.payload.action === 'opened' ? 'Opened' : 'Updated') + ' an issue in';
    else if (e.type === 'ForkEvent') text = 'Forked';
    if (text) merged.push({ kind: e.type, repo, own, text, at: e.created_at, full: e.repo.name });
  }
  return [merged.slice(0, 8), 'Live from GitHub.'];
}

export function Experience({ openProject }: { openProject: (n: string) => void }) {
  const { events, repos } = useData();
  const { busy, note, download } = useResume();
  const [items, src] = activityItems(events, repos);
  return (
    <section id="experience" className="border-t border-line scroll-mt-16">
      <div className={`${W} py-20 md:py-28 grid lg:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)] gap-14 lg:gap-20`}>
        <div>
          <Eyebrow id="experience" />
          <h2 className="text-[clamp(32px,4vw,48px)] font-bold tracking-[-0.02em] leading-[1.05]">Experience</h2>
          <ol className="mt-10">
            {EXPERIENCE.map((x) => (
              <li key={x.what} className="grid sm:grid-cols-[9rem_1fr] gap-x-8 gap-y-1 py-6 border-t border-line">
                <p className="text-[14px] text-mute pt-1">{x.when}</p>
                <div><p className="text-[19px] font-semibold leading-snug">{x.what}</p><p className="text-[15px] text-mute">{x.where}</p><p className="mt-2 text-[16px] leading-relaxed">{x.note}</p></div>
              </li>
            ))}
          </ol>
          <div className="mt-8 flex flex-wrap gap-3"><button className={`${B_LINE} h-11`} onClick={download} disabled={busy}>{busy ? 'Preparing…' : 'Download the full resume'}</button></div>
          {note && <p className="mt-3 text-[14px] text-mute">{note}</p>}
        </div>
        <div>
          <h3 className="text-[22px] font-bold">On GitHub lately</h3>
          <p className="mt-1 text-[15px] text-mute">{src}</p>
          <ul className="mt-6">
            {items.length ? items.map((x, i) => (
              <li key={i} className="py-3 border-t border-line flex gap-4 justify-between items-baseline">
                <span className="text-[15px]">{x.text}{' '}
                  {x.own && repos.find((r) => r.name === x.repo)
                    ? <button className="font-semibold hover:text-steel" onClick={() => openProject(x.repo)}>{x.repo}</button>
                    : <a className="font-semibold hover:text-steel" href={`https://github.com/${x.full}`} target="_blank" rel="noopener">{x.full}</a>}
                </span>
                <span className="shrink-0 text-[13px] text-mute">{x.at ? ago(x.at) : sinceDate(x.pushed!)}</span>
              </li>
            )) : <li className="py-3 border-t border-line text-mute">Nothing public in the last few weeks.</li>}
          </ul>
        </div>
      </div>
    </section>
  );
}

export function Skills() {
  return (
    <section id="skills" className="border-t border-line scroll-mt-16">
      <div className={`${W} py-20 md:py-28`}>
        <Eyebrow id="skills" />
        <div className="flex flex-wrap items-end justify-between gap-6">
          <h2 className="text-[clamp(32px,4vw,48px)] font-bold tracking-[-0.02em] leading-[1.05]">Skills</h2>
          <p className="text-[14px] text-mute"><span className="text-ink font-medium">Daily</span>: in my work every week. <span className="text-ink font-medium">Working</span>: used in real projects. <span className="text-ink font-medium">Learning</span>: in progress.</p>
        </div>
        <div className="mt-10 grid sm:grid-cols-2 lg:grid-cols-4 gap-x-10 gap-y-10">
          {SKILL_GROUPS.map(([g, items]) => (
            <div key={g}>
              <h3 className="text-[15px] font-semibold pb-3 border-b border-ink">{g}</h3>
              <ul>{items.map(([n, l]) => (
                <li key={n} className="flex justify-between gap-4 py-3 border-b border-line text-[16px]"><span>{n}</span><span className={`text-[14px] ${l === 'daily' ? 'text-steel font-medium' : 'text-mute'}`}>{l[0].toUpperCase() + l.slice(1)}</span></li>
              ))}</ul>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
