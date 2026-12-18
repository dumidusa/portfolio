'use client';
import { useEffect, useRef, useState } from 'react';
import { prefersReducedMotion, store } from '@/lib/format';

const WORDS = ['whoami', 'ls projects/', 'cat blog/lfs-on-ubuntu.md', 'ascii play donut'];

/** typing loop on the shell side of the split */
function useTyper() {
  const [text, setText] = useState('');
  useEffect(() => {
    if (prefersReducedMotion()) { setText(WORDS[0]); return; }
    let w = 0, i = 0, del = false, id = 0 as any;
    const step = () => {
      const word = WORDS[w];
      if (!del) { i++; setText(word.slice(0, i)); if (i === word.length) { del = true; id = setTimeout(step, 1400); return; } }
      else { i--; setText(word.slice(0, i)); if (i === 0) { del = false; w = (w + 1) % WORDS.length; } }
      id = setTimeout(step, del ? 35 : 70 + Math.random() * 60);
    };
    step();
    return () => clearTimeout(id);
  }, []);
  return text;
}

export default function StartScreen() {
  const typed = useTyper();
  const cli = useRef<HTMLButtonElement>(null);
  const gui = useRef<HTMLButtonElement>(null);
  const [picked, setPicked] = useState<'cli' | 'gui' | null>(null);
  const [last, setLast] = useState<string | null>(null);

  useEffect(() => {
    const l = store.get('session');
    setLast(l);
    (l === 'gui' ? gui : cli).current?.focus({ preventScroll: true });
  }, []);

  const pick = (which: 'cli' | 'gui') => {
    store.set('session', which);
    const go = () => { location.hash = which === 'cli' ? 'cli' : 'home'; };
    if (prefersReducedMotion()) { go(); return; }
    setPicked(which);
    setTimeout(go, 600);
  };
  /* the chosen side grows over the other one */
  const sideStyle = (me: 'cli' | 'gui'): React.CSSProperties | undefined =>
    !picked ? undefined : picked === me ? { flexGrow: 40, transition: 'flex-grow .6s cubic-bezier(.65,0,.35,1)' } : { flexGrow: 0.0001, opacity: 0, transition: 'flex-grow .55s cubic-bezier(.65,0,.35,1), opacity .55s' };

  return (
    <section id="start" className="fixed inset-0 z-30 flex flex-col md:flex-row" aria-label="Pick a session"
      onKeyDown={(e) => {
        if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') { cli.current?.focus(); e.preventDefault(); }
        if (e.key === 'ArrowRight' || e.key === 'ArrowDown') { gui.current?.focus(); e.preventDefault(); }
      }}>
      <div id="split" className={`flex flex-col md:flex-row w-full h-full ${picked ? 'picked' : ''}`}>
        <button ref={cli} onClick={() => pick('cli')} style={sideStyle('cli')} aria-label={'Enter the shell' + (last === 'cli' ? ' (your last choice)' : '')}
          className="side dark flex-1 grow bg-night text-snow2 text-left flex flex-col justify-between gap-6 p-8 md:p-14 overflow-hidden">
          <pre aria-hidden="true" className="text-frost leading-tight text-[clamp(14px,2.2vw,26px)]">{'╺┳┓╻ ╻┏┳┓╻╺┳┓╻ ╻\n ┃┃┃ ┃┃┃┃┃ ┃┃┃ ┃\n╺┻┛┗━┛╹ ╹╹╺┻┛┗━┛'}</pre>
          <span className="font-mono text-[15px] leading-relaxed">
            <span className="block text-frost text-[13px]">archbox · Linux From Scratch 13.1 · tty1</span>
            <span className="block"><span className="text-fog">guest@archbox ~ $</span> <span>{typed}</span><span className="cur" /></span>
          </span>
          <span className="flex flex-col gap-1">
            <span className="font-sans font-bold text-snow text-[clamp(30px,3.6vw,48px)] leading-[1.05]">Enter the shell</span>
            <span className="text-fog text-[15px]">A real shell with pipes, man pages and live GitHub data. It types the first commands for you.</span>
          </span>
        </button>
        <button ref={gui} onClick={() => pick('gui')} style={sideStyle('gui')} aria-label={'Open the site' + (last === 'gui' ? ' (your last choice)' : '')}
          className="side flex-1 grow bg-snow2 text-ink text-left flex flex-col justify-between gap-6 p-8 md:p-14 overflow-hidden">
          <span className="hidden md:block w-full max-w-[420px] rounded-lg border border-line bg-white shadow-sm overflow-hidden" aria-hidden="true">
            <span className="flex items-center gap-2 h-7 px-3 bg-line/60 font-mono text-[11px] text-mute">about</span>
            <span className="flex flex-col gap-2 p-4"><span className="block h-2 w-2/3 bg-line rounded" /><span className="block h-2 w-11/12 bg-snow2 rounded" /><span className="block h-2 w-1/2 bg-snow2 rounded" /><span className="block h-2 w-3/4 bg-snow2 rounded" /></span>
          </span>
          <span className="flex flex-col gap-1">
            <span className="font-bold text-[clamp(30px,3.6vw,48px)] leading-[1.05]">Open the site</span>
            <span className="text-mute text-[15px]">The full portfolio. Work, writing, resume.</span>
          </span>
        </button>
      </div>
    </section>
  );
}
