'use client';
import { useEffect, useRef, useState } from 'react';
import { CONFIG, asset } from '@/lib/config';
import { ago, sinceDate } from '@/lib/format';
import { useData } from '@/lib/store';
import { loadImg } from '@/lib/ascii/mosaic';
import { heroRender } from '@/lib/ascii/render';
import { B_INK, B_LINE, W, useClock } from '../ui';
import { useResume } from '../useResume';

function Sys() {
  const { contrib, repos } = useData();
  const t = useClock(CONFIG.tz);
  const cell = (k: string, v: React.ReactNode, sub?: string) => (
    <div className="bg-white px-3.5 py-3">
      <div className="text-mute text-[11.5px]">{k}</div>
      <div className="mt-0.5 text-ink text-[14px] truncate">{v}</div>
      {sub && <div className="text-fog text-[11.5px] truncate">{sub}</div>}
    </div>
  );
  return (
    <div id="sys" className="mt-10 grid grid-cols-2 sm:grid-cols-4 gap-px rounded-lg overflow-hidden border border-line bg-line font-mono text-[12.5px]">
      {cell('local time', <span>{t}</span>, 'Colombo · UTC+05:30')}
      {cell('status', <><span className="text-[#4F8A5B]">●</span> available</>, 'DevOps / backend')}
      {cell('github', `${repos.length} repos`, `${contrib.total} contributions / yr`)}
      {cell('uptime', '22y', 'still compiling')}
    </div>
  );
}

function HeroLive({ openProject }: { openProject: (n: string) => void }) {
  const { events, repos } = useData();
  const push = (events || []).find((e) => e.type === 'PushEvent');
  const link = (n: string) => (
    <button className="text-ink underline decoration-line underline-offset-4 hover:decoration-ink" onClick={() => openProject(n)}>{n}</button>
  );
  let body: React.ReactNode = null;
  if (push) {
    const n = push.repo.name.split('/')[1];
    body = <>Latest on GitHub: pushed to {link(n)} {ago(push.created_at)}</>;
  } else if (repos[0]) {
    const r = repos[0];
    body = <>Latest on GitHub: updated {link(r.name)} {r.pushedAt ? ago(r.pushedAt) : sinceDate(r.pushed)}</>;
  }
  return <p id="heroLive" className="mt-4 font-mono text-[13px] text-mute">{body}</p>;
}

/** ASCII rows rasterise top to bottom, then the real photo decodes over them */
function Portrait() {
  const cv = useRef<HTMLCanvasElement>(null);
  const ctl = useRef<{ play(): void; stop(): void } | null>(null);
  const [stage, setStage] = useState('starting renderer…');
  useEffect(() => {
    let alive = true;
    Promise.all([loadImg(asset('images/hero-ascii.jpg')), loadImg(asset('images/hero.jpg'))]).then(([a, p]) => {
      if (!alive || !a || !p || !cv.current) return;
      ctl.current = heroRender(cv.current, a, p, setStage);
    });
    return () => { alive = false; ctl.current?.stop(); };
  }, []);
  return (
    <figure className="m-0 hero-art">
      <div className="rounded-xl bg-[#0b0d11] border border-night overflow-hidden shadow-[0_30px_60px_-30px_rgba(46,52,64,.55)]">
        <div className="flex items-center gap-2 h-9 px-3 bg-night text-fog font-mono text-[12px]">
          <span className="w-2.5 h-2.5 rounded-full bg-[#BF616A]" /><span className="w-2.5 h-2.5 rounded-full bg-[#EBCB8B]" /><span className="w-2.5 h-2.5 rounded-full bg-[#A3BE8C]" />
          <span className="ml-2 truncate">~/pictures/me.jpg · render --ascii --then photo</span>
          <button className="ml-auto shrink-0 whitespace-nowrap text-frost hover:underline" onClick={() => ctl.current?.play()}>↻ re-render</button>
        </div>
        <div id="portrait" className="relative h-[clamp(360px,58vh,560px)] prot" onContextMenu={(e) => e.preventDefault()}>
          <canvas ref={cv} className="w-full h-full block" role="img" aria-label={`Portrait of ${CONFIG.name}, drawn first in text characters, then as the photo.`} />
        </div>
        <div className="flex flex-wrap gap-x-4 gap-y-1 px-3 py-2 border-t border-night font-mono text-[12px] text-fog"><span>{stage}</span></div>
      </div>
    </figure>
  );
}

export default function Hero({ openProject }: { openProject: (n: string) => void }) {
  const { busy, note, download } = useResume();
  return (
    <section id="home" className={`blueprint ${W} pt-12 md:pt-20 pb-20 md:pb-28 grid lg:grid-cols-[minmax(0,1.15fr)_minmax(0,.85fr)] gap-12 lg:gap-16 items-center`}>
      <div className="hero rise">
        <p className="inline-flex items-center gap-2 rounded-full border border-line bg-white pl-2.5 pr-3.5 h-8 text-[14px] text-mute"><span className="w-2 h-2 rounded-full bg-steel" />{CONFIG.status}</p>
        <p className="mt-8 text-[17px] text-mute">{CONFIG.name}, {CONFIG.role} in {CONFIG.location.split(',')[0]}</p>
        <h1 className="mt-3 font-bold tracking-[-0.03em] leading-[1.02] text-[clamp(40px,6.2vw,78px)] max-w-[15ch]">{CONFIG.headline}</h1>
        <p className="mt-6 text-[18px] leading-relaxed text-mute max-w-[56ch]">{CONFIG.intro}</p>
        <div className="mt-9 flex flex-wrap gap-3">
          <a href="#work" className={B_INK}>See selected work</a>
          <button className={B_LINE} onClick={download} disabled={busy}>{busy ? 'Preparing…' : 'Download resume'}</button>
        </div>
        {note && <p className="mt-3 text-[14px] text-mute">{note}</p>}
        <Sys />
        <HeroLive openProject={openProject} />
      </div>
      <Portrait />
    </section>
  );
}
