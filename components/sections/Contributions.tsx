'use client';
import { useEffect, useMemo, useRef, useState } from 'react';
import { CONFIG } from '@/lib/config';
import { fmtDate } from '@/lib/format';
import { useData } from '@/lib/store';
import { CONTRIB_SNAPSHOT_DATE, type Day } from '@/lib/data/contributions';
import { W } from '../ui';

const CL = ['#E5E9F0', '#B7D7E2', '#88C0D0', '#5E81AC', '#2E3440'];
const WD = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
const at = (d: string) => new Date(d + 'T12:00:00');

/** the full-year GitHub graph, with streaks and a per-month bar chart */
export default function Contributions() {
  const { contrib: D } = useData();
  const scroller = useRef<HTMLDivElement>(null);
  const [hover, setHover] = useState('hover a day');

  const v = useMemo(() => {
    const days = D.days;
    const byDate = new Map(days.map((d) => [d.date, d]));
    const first = at(days[0].date), last = at(days[days.length - 1].date);
    const st = new Date(first); st.setDate(st.getDate() - st.getDay());
    const weeks: (Day | null)[][] = [];
    for (const d = new Date(st); d <= last; d.setDate(d.getDate() + 1)) {
      const k = d.toISOString().slice(0, 10);
      if (d.getDay() === 0) weeks.push([]);
      weeks[weeks.length - 1].push(byDate.get(k) || (d < first ? null : { date: k, count: 0, level: 0 }));
    }
    const nz = days.filter((d) => d.count).map((d) => d.count).sort((a, b) => a - b);
    const q = (p: number) => (nz.length ? nz[Math.min(nz.length - 1, Math.floor(nz.length * p))] : 1);
    const lvl = (d: Day) => (d.level != null && D.live ? d.level : !d.count ? 0 : d.count <= q(0.25) ? 1 : d.count <= q(0.5) ? 2 : d.count <= q(0.8) ? 3 : 4);
    let cur = 0, best = 0, run = 0;
    days.forEach((d) => { if (d.count) { run++; if (run > best) best = run; } else run = 0; });
    for (let i = days.length - 1; i >= 0; i--) { if (days[i].count) cur++; else if (i < days.length - 1 || cur) break; }
    const active = days.filter((d) => d.count).length, top = [...days].sort((a, b) => b.count - a.count)[0];
    const wd = [0, 0, 0, 0, 0, 0, 0]; days.forEach((d) => (wd[at(d.date).getDay()] += d.count));
    const bw = wd.indexOf(Math.max(...wd));
    const months: { m: string; c: number }[] = [];
    days.forEach((d) => { const m = d.date.slice(0, 7); if (!months.length || months[months.length - 1].m !== m) months.push({ m, c: 0 }); months[months.length - 1].c += d.count; });
    const mm = Math.max(1, ...months.map((x) => x.c));
    const mlab = weeks.map((w) => { const f = w.find(Boolean); if (!f) return ''; const dt = at(f.date); return dt.getDate() <= 7 ? dt.toLocaleDateString('en-GB', { month: 'short' }) : ''; });
    return { weeks, lvl, cur, best, active, top, bw, months, mm, mlab };
  }, [D]);

  useEffect(() => { const h = scroller.current; if (h) h.scrollLeft = h.scrollWidth; }, [v]);

  const kpi = (val: React.ReactNode, l: string) => (
    <div className="bg-white p-4 md:p-5"><div className="font-mono text-[clamp(22px,2.4vw,30px)] font-medium tracking-[-0.02em] text-ink">{val}</div><div className="mt-1 text-[13px] text-mute">{l}</div></div>
  );
  const onOver = (d: Day) => setHover(`› ${at(d.date).toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' })} · ${d.count} contribution${d.count === 1 ? '' : 's'}`);

  return (
    <section id="activity" className="border-t border-line scroll-mt-16">
      <div className={`${W} py-20 md:py-28`}>
        <p className="font-mono text-[13px] text-steel">$ gh contributions --user {CONFIG.handle} --last 365d</p>
        <div className="mt-3 flex flex-wrap items-end justify-between gap-4">
          <h2 className="text-[clamp(32px,4vw,48px)] font-bold tracking-[-0.02em] leading-[1.05]"><span className="font-mono">{D.total}</span> contributions in the last year</h2>
          <p className="font-mono text-[12.5px] text-mute">{D.live ? <><span className="text-steel">●</span> live from GitHub</> : `saved copy from ${CONTRIB_SNAPSHOT_DATE} · loads live when hosted`}</p>
        </div>
        <div className="mt-10 grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-px rounded-lg overflow-hidden border border-line bg-line">
          {kpi(D.total, 'contributions')}{kpi(v.active, 'active days')}{kpi(v.best + 'd', 'longest streak')}{kpi(v.cur + 'd', 'current streak')}
          {kpi(v.top ? v.top.count : 0, 'best day · ' + (v.top ? fmtDate(v.top.date) : ''))}{kpi(WD[v.bw].slice(0, 3), 'busiest weekday')}
        </div>
        <div className="mt-6 rounded-lg border border-line bg-white p-4 md:p-6">
          <div ref={scroller} className="overflow-x-auto pb-2">
            <div className="grid gap-[3px] w-full min-w-[700px]" style={{ gridTemplateColumns: `28px repeat(${v.weeks.length},minmax(0,1fr))` }}>
              <span />
              {v.mlab.map((l, i) => <span key={'m' + i} className="font-mono text-[10.5px] text-mute h-4 whitespace-nowrap overflow-visible">{l}</span>)}
              {[0, 1, 2, 3, 4, 5, 6].flatMap((r) => [
                <span key={'l' + r} className="font-mono text-[10.5px] text-mute self-center">{r === 1 ? 'Mon' : r === 3 ? 'Wed' : r === 5 ? 'Fri' : ''}</span>,
                ...v.weeks.map((w, i) => {
                  const d = w[r];
                  return d
                    ? <i key={r + '-' + i} className="block w-full aspect-square rounded-[2px] hover:outline hover:outline-1 hover:outline-ink" style={{ background: CL[v.lvl(d)] }} onPointerOver={() => onOver(d)} />
                    : <i key={r + '-' + i} />;
                }),
              ])}
            </div>
          </div>
          <div className="mt-3 flex flex-wrap items-center gap-x-6 gap-y-2 font-mono text-[12.5px] text-mute">
            <span>{hover}</span>
            <span className="ml-auto flex items-center gap-1.5">less {CL.map((c) => <i key={c} className="inline-block w-3 h-3 rounded-[3px]" style={{ background: c }} />)} more</span>
          </div>
        </div>
        <div className="mt-6 rounded-lg border border-line bg-white p-4 md:p-6">
          <p className="font-mono text-[12.5px] text-mute">contributions per month</p>
          <div className="mt-4 flex items-end gap-2 h-36">
            {v.months.map((x) => (
              <div key={x.m} className="flex-1 flex flex-col items-center justify-end h-full gap-1">
                <span className="font-mono text-[11px] text-mute">{x.c || ''}</span>
                <span className={`w-full rounded-t-[3px] ${x.c ? 'bg-steel' : 'bg-snow2'}`} style={{ height: `${x.c ? Math.max(4, (x.c / v.mm) * 100) : 3}%` }} />
                <span className="font-mono text-[10.5px] text-mute">{new Date(x.m + '-15T12:00:00').toLocaleDateString('en-GB', { month: 'short' })}</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
