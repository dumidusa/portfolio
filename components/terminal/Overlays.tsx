'use client';
import { useEffect, useRef } from 'react';
import { prefersReducedMotion } from '@/lib/format';
import { fontFamily } from '@/lib/ascii/mosaic';

/** cmatrix: any key or click ends it */
export function Matrix({ color, onClose }: { color: (k: any) => string; onClose: () => void }) {
  const cv = useRef<HTMLCanvasElement>(null);
  const close = useRef(onClose); close.current = onClose;
  useEffect(() => {
    const c = cv.current!, x = c.getContext('2d')!, dpr = Math.min(2, devicePixelRatio || 1), W = innerWidth, H = innerHeight, RM = prefersReducedMotion();
    c.width = W * dpr; c.height = H * dpr; x.scale(dpr, dpr);
    const fs = 16, cols = Math.ceil(W / fs), drops = Array(cols).fill(0).map(() => Math.random() * -40), G = 'ｱｲｳｴｵｶｷｸｹｺ01<>{}[]$#*+=';
    const font = fontFamily('--font-jet');
    let run = true, to = 0 as any;
    x.fillStyle = color('crust'); x.fillRect(0, 0, W, H);
    const f = () => {
      if (!run) return;
      x.fillStyle = color('crust') + '2a'; x.fillRect(0, 0, W, H); x.font = `${fs}px ${font}`;
      drops.forEach((d, i) => {
        x.fillStyle = Math.random() < 0.05 ? color('text') : i % 7 === 0 ? color('mauve') : color('green');
        x.fillText(G[(Math.random() * G.length) | 0], i * fs, d * fs);
        drops[i] = d * fs > H && Math.random() > 0.975 ? 0 : d + 1;
      });
      to = setTimeout(() => requestAnimationFrame(f), RM ? 200 : 45);
    };
    f();
    const stop = () => close.current();
    const arm = setTimeout(() => addEventListener('keydown', stop, true), 300);
    return () => { run = false; clearTimeout(to); clearTimeout(arm); removeEventListener('keydown', stop, true); };
  }, [color]);
  return <div id="matrix" className="scr" onClick={() => close.current()}><canvas ref={cv} /></div>;
}

/** `sudo rm -rf /`: a kernel panic, then back to the start */
export function Panic({ onClose }: { onClose: () => void }) {
  const close = useRef(onClose); close.current = onClose;
  useEffect(() => { const t = setTimeout(() => close.current(), 3500); return () => clearTimeout(t); }, []);
  return (
    <div id="matrix" className="scr" style={{ padding: 18, font: '14px/1.5 var(--mono)', color: 'var(--text)', whiteSpace: 'pre-wrap' }}>
      <span className="red">[ 66.613370] Kernel panic - not syncing: Attempted to kill init! exitcode=0x0000dead</span>
      {'\n[ 66.613371] CPU: 0 PID: 1 Comm: rm Tainted: G O 7.1.8-lfs #1\n[ 66.613372] Call Trace:\n[ 66.613374]  panic+0x118/0x2f0\n[ 66.613377]  portfolio_protect_root+0x42/0x42\n'}
      <span className="red">[ 66.613380] ---[ end Kernel panic: nice try. rebooting… ]---</span>
    </div>
  );
}
