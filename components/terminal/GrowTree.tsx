'use client';
import { useEffect, useRef, useState } from 'react';
import { prefersReducedMotion } from '@/lib/format';
import { GHOST } from '@/lib/shell/ghost-state';
import { runTree } from '@/lib/shell/tree';

/** the reveal after `ssh ghost@localhost -p 1337`: grow.js, full screen. Esc, Enter, Space or "skip" ends it. */
export default function GrowTree({ onDone }: { onDone: () => void }) {
  const cv = useRef<HTMLCanvasElement>(null);
  const pre = useRef<HTMLPreElement>(null);
  const tm = useRef<HTMLElement>(null);
  const pg = useRef<HTMLElement>(null);
  const st = useRef<HTMLDivElement>(null);
  const [out, setOut] = useState(false);
  const doneRef = useRef(onDone); doneRef.current = onDone;

  useEffect(() => {
    let finished = false;
    const d = GHOST.data;
    const labels = d ? [...d.dossiers, ...d.ideas, ...d.research].map((x) => x.id) : [];
    const finish = () => {
      if (finished) return; finished = true;
      ctl.stop(); removeEventListener('keydown', key, true);
      setOut(true);
      setTimeout(() => doneRef.current(), prefersReducedMotion() ? 0 : 450);
    };
    const key = (e: KeyboardEvent) => { if (e.key === 'Escape' || e.key === 'Enter' || e.key === ' ') { e.preventDefault(); e.stopPropagation(); finish(); } };
    const ctl = runTree({ canvas: cv.current!, pre: pre.current!, timer: tm.current!, progress: pg.current!, stages: [...st.current!.querySelectorAll<HTMLElement>('[data-s]')] }, labels, finish);
    addEventListener('keydown', key, true);
    (window as any).__growSkip = finish;
    return () => { finished = true; ctl.stop(); removeEventListener('keydown', key, true); };
  }, []);

  return (
    <div id="grow" className={out ? 'out' : ''}>
      <div className="gw">
        <div className="gbar"><i /><i /><i /><span className="gtl">ghost@underground — grow.js</span><span className="gport">localhost:1337</span></div>
        <canvas ref={cv} />
        <div className="gst" ref={st}>
          <span data-s="0">● skeleton</span><span data-s="1">● wood</span><span data-s="2">● ideas</span><span data-s="3">● petals</span><b className="gt" ref={tm}>00:00</b>
        </div>
        <div className="gprog"><i ref={pg} /></div>
      </div>
      <div className="ged">
        <div className="gtabs">
          <span>kernel.c</span><span>roots.sh</span><span className="on">grow.js</span>
          <span className="gskip" role="button" tabIndex={0} onClick={() => (window as any).__growSkip?.()}>skip ›</span>
        </div>
        <pre ref={pre} />
      </div>
    </div>
  );
}
