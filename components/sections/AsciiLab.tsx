'use client';
import { useCallback, useEffect, useRef, useState } from 'react';
import { asset } from '@/lib/config';
import { prefersReducedMotion } from '@/lib/format';
import { drawFace, drawMosaic, loadImg } from '@/lib/ascii/mosaic';
import { ACAP, GALLERY, runFx } from '@/lib/ascii/fx';
import { Eyebrow, W } from '../ui';

const PIECES: [string, string, 'fx' | 'g'][] = [
  ['deploy', 'Blue/green deploy', 'fx'], ['raft', 'Raft election', 'fx'], ['sandwich', 'Sandwich attack', 'fx'], ['fire', 'Fire', 'fx'],
  ['plasma', 'Plasma', 'fx'], ['starfield', 'Starfield', 'fx'], ['donut', 'Donut', 'fx'], ['life', 'Game of Life', 'fx'],
  ['rack', 'Server rack', 'g'], ['cat', 'Cat on the keyboard', 'g'], ['mountains', 'Ridge line', 'g'],
];
const MODES: [Mode, string][] = [['color', 'Colour'], ['mono', 'Mono'], ['term', 'Terminal']];
type Mode = 'color' | 'mono' | 'term';
const chip = (on: boolean) => `h-9 px-3.5 rounded-full text-[14px] border transition-colors ${on ? 'border-frost text-frost' : 'border-night3 text-fog hover:text-snow2 hover:border-fog'}`;

function SelfPortrait() {
  const [mode, setMode] = useState<Mode>('color');
  const [dim, setDim] = useState('');
  const cv = useRef<HTMLCanvasElement>(null);
  const draw = useCallback(() => {
    const c = cv.current; if (!c) return;
    if (mode === 'term') { const r = drawFace(c); setDim(`${r.cols}×${r.rows} characters · the same render as the terminal`); return; }
    loadImg(asset('images/head-ascii.jpg')).then((im) => {
      if (!im || !c.isConnected) return;
      const m = drawMosaic(c, im, innerWidth < 640 ? 80 : 120, mode);
      setDim(`${m.cols}×${m.rows} characters · ${mode === 'mono' ? 'mono' : 'each one keeps the photo’s colour'}`);
    });
  }, [mode]);
  useEffect(() => {
    draw();
    const box = cv.current?.parentElement; if (!box) return;
    let rw = 0;
    const ro = new ResizeObserver((es) => { const w = Math.round(es[0].contentRect.width); if (rw && Math.abs(w - rw) > 8) draw(); rw = w; });
    ro.observe(box);
    return () => ro.disconnect();
  }, [draw]);
  return (
    <div className="rounded-xl bg-night2 p-5 md:p-7 flex flex-col min-w-0">
      <div className="flex items-center justify-between gap-4"><h3 className="text-[17px] font-semibold text-snow">Self-portrait</h3></div>
      <div className="mt-4 flex flex-wrap gap-1.5" role="group" aria-label="Character set">
        {MODES.map(([k, l]) => <button key={k} aria-pressed={mode === k} className={chip(mode === k)} onClick={() => setMode(k)}>{l}</button>)}
      </div>
      <div className="mt-5 flex-1 flex items-center justify-center min-h-[300px] rounded-lg bg-[#0b0d11] p-3 md:p-5 prot" onContextMenu={(e) => e.preventDefault()}>
        <canvas ref={cv} className="w-full max-w-[600px] block" role="img" aria-label="ASCII portrait of Dumidu" />
      </div>
      <p className="mt-3 font-mono text-[12px] text-fog">{dim}</p>
    </div>
  );
}

/** live text animations; they only run while the section is on screen */
function Motion({ visible }: { visible: boolean }) {
  const [piece, setPiece] = useState('deploy');
  const [speed, setSpeed] = useState(1);
  const [paused, setPaused] = useState(false);
  const pre = useRef<HTMLPreElement>(null);
  const fxCtl = useRef<ReturnType<typeof runFx> | null>(null);
  const spd = useRef(speed);
  spd.current = speed;
  const running = visible && !paused;

  useEffect(() => {
    const el = pre.current;
    if (!el || !running) return;
    const p = PIECES.find((x) => x[0] === piece)!;
    if (p[2] === 'fx') {
      fxCtl.current = runFx(el, piece, { speed: spd.current, maxRows: 26 });
      return () => { fxCtl.current?.stop(); fxCtl.current = null; };
    }
    const g = GALLERY.find((x) => x.id === piece)!;
    let raf = 0, t = 0, last = performance.now();
    const tick = (now: number) => {
      t += Math.max(0, (now - last) / 1000) * spd.current; last = now;
      el.textContent = g.static ? g.art! : g.anim!(t);
      if (!g.static && !prefersReducedMotion()) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [piece, running]);

  useEffect(() => { fxCtl.current?.speed(speed); }, [speed]);

  return (
    <div className="rounded-xl bg-night2 p-5 md:p-7 flex flex-col min-w-0">
      <div className="flex items-center justify-between gap-4">
        <h3 className="text-[17px] font-semibold text-snow">Motion and pieces</h3>
        <button className="h-9 px-3.5 rounded-md border border-night3 text-[14px] hover:border-fog" onClick={() => setPaused(!paused)}>{paused ? 'Play' : 'Pause'}</button>
      </div>
      <div className="mt-4 flex flex-wrap gap-1.5" role="group" aria-label="Choose a piece">
        {PIECES.map(([k, l]) => <button key={k} aria-pressed={piece === k} className={chip(piece === k)} onClick={() => { setPiece(k); setPaused(false); }}>{l}</button>)}
      </div>
      <p className="mt-4 text-[14px] leading-[1.5] text-fog min-h-[42px]">{ACAP[piece] || 'Just for fun: drawn live from text characters.'}</p>
      <div className="mt-3 flex-1 min-h-[320px] flex items-center">
        <pre ref={pre} className="w-full text-[11px] md:text-[13px] leading-[1.0] text-snow2 overflow-hidden" aria-label="text animation" />
      </div>
      <label className="mt-4 flex items-center gap-3 text-[14px] text-fog">Speed
        <input type="range" min=".25" max="3" step=".25" value={speed} onChange={(e) => setSpeed(+e.target.value)} className="flex-1 max-w-[220px]" />
      </label>
    </div>
  );
}

export default function AsciiLab() {
  const ref = useRef<HTMLElement>(null);
  const [visible, setVisible] = useState(false);
  useEffect(() => {
    const el = ref.current; if (!el) return;
    const io = new IntersectionObserver((es) => es.forEach((e) => setVisible(e.isIntersecting)), { threshold: 0.1 });
    io.observe(el);
    return () => io.disconnect();
  }, []);
  return (
    <section ref={ref} id="ascii" className="dark bg-night text-snow2 scroll-mt-16">
      <div className={`${W} py-20 md:py-28`}>
        <div className="max-w-[62ch]">
          <Eyebrow id="ascii" dark />
          <h2 className="text-[clamp(32px,4vw,48px)] font-bold tracking-[-0.02em] leading-[1.05] text-snow">ASCII</h2>
          <p className="mt-3 text-[17px] text-fog">A side interest: pictures and motion made only from text characters. Everything here is drawn live in your browser.</p>
        </div>
        <div className="mt-12 grid lg:grid-cols-[minmax(0,.9fr)_minmax(0,1.1fr)] gap-6">
          <SelfPortrait />
          <Motion visible={visible} />
        </div>
      </div>
    </section>
  );
}
