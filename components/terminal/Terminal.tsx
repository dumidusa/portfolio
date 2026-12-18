'use client';
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { CONFIG } from '@/lib/config';
import { esc, prefersReducedMotion, sleep } from '@/lib/format';
import { getData } from '@/lib/store';
import { FX, GALLERY, runFx } from '@/lib/ascii/fx';
import { CHIPS, HINTS, HIST, S, K, complete, promptHtml, runPipe, type FxSpec, type Sh } from '@/lib/shell/commands';
import { GCHIPS, GHINTS } from '@/lib/shell/ghost';
import { GHOST, HOME } from '@/lib/shell/ghost-state';
import { attachTheme, currentTheme, paintGhost, themeColor } from '@/lib/shell/themes';
import { short } from '@/lib/shell/commands';
import GrowTree from './GrowTree';
import { Matrix, Panic } from './Overlays';

type Line = { id: number; html?: string; cls?: string; fx?: FxSpec };
type Note = { id: number; t: string; b: string };

const isMobile = () => matchMedia('(pointer:coarse)').matches;

/** a live animation printed into the scrollback; it freezes when the next command runs */
function FxLine({ spec, live }: { spec: FxSpec; live: boolean }) {
  const pre = useRef<HTMLPreElement>(null);
  useEffect(() => {
    const el = pre.current; if (!el || !live) return;
    if ('fx' in spec) { const c = runFx(el, spec.fx, { maxRows: 22 }); return () => c.stop(); }
    const g = GALLERY.find((x) => x.id === spec.art)!;
    if (g.static) { el.textContent = g.art!; return; }
    let raf = 0; const t0 = performance.now();
    const f = (t: number) => { el.textContent = g.anim!(Math.max(0, t - t0) / 1000); if (!prefersReducedMotion()) raf = requestAnimationFrame(f); };
    raf = requestAnimationFrame(f);
    return () => cancelAnimationFrame(raf);
  }, [spec, live]);
  return <pre ref={pre} style={{ margin: 0, color: 'var(--mauve)', lineHeight: 1.02, overflow: 'hidden', width: 'min(100%,900px)' }} />;
}

/** a real-feeling zsh: pipes, &&, Tab completion, history, man pages, and something hidden */
export default function Terminal() {
  const root = useRef<HTMLDivElement>(null);
  const scroller = useRef<HTMLDivElement>(null);
  const input = useRef<HTMLInputElement>(null);
  const nextId = useRef(1);
  const [lines, setLines] = useState<Line[]>([]);
  const [liveFx, setLiveFx] = useState<number | null>(null);
  const [cwd, setCwd] = useState(HOME);
  const [ghost, setGhost] = useState(false);
  const [asking, setAsking] = useState<{ cb: (v: string) => void; secret: boolean } | null>(null);
  const [busy, setBusy] = useState(false);
  const [hint, setHint] = useState(HINTS[HINTS.length - 1]);
  const [notes, setNotes] = useState<Note[]>([]);
  const [overlay, setOverlay] = useState<null | 'matrix' | 'panic'>(null);
  const [tree, setTree] = useState<null | { done?: () => void }>(null);
  const [theme, setTheme] = useState('archbox');
  const [clock, setClock] = useState('');
  const hi = useRef(-1);
  const askRef = useRef(asking); askRef.current = asking;
  const busyRef = useRef(false);

  /* ---------- what commands can do ---------- */
  const sh = useRef<Sh>(null as any);
  if (!sh.current) {
    const push = (l: Omit<Line, 'id'>) => { const id = nextId.current++; setLines((ls) => [...ls, { id, ...l }]); return id; };
    sh.current = {
      cwd: HOME,
      print(html, cls) {
        const id = push({ html, cls });
        return { set: (h: string) => setLines((ls) => ls.map((l) => (l.id === id ? { ...l, html: h } : l))) };
      },
      printFx(spec) { const id = push({ fx: spec, cls: 'art' }); setLiveFx(id); },
      clear() { setLines([]); },
      ask(label, secret, cb) { push({ html: esc(label), cls: 'askl' }); setAsking({ cb, secret }); setTimeout(() => input.current?.focus({ preventScroll: true }), 0); },
      width: () => scroller.current?.clientWidth || 800,
      go(where) { location.hash = where === 'site' ? 'home' : 'start'; },
      overlay(kind) { setOverlay(kind); },
      grow(done) { setTree({ done }); },
      notify(t, b) { const id = nextId.current++; setNotes((n) => [...n, { id, t, b }]); setTimeout(() => setNotes((n) => n.filter((x) => x.id !== id)), 5000); },
      reboot() { setLines([]); boot(); },
      refresh() { setGhost(GHOST.on); setCwd(sh.current.cwd); setTheme(currentTheme()); },
    };
  }

  const run = useCallback((line: string) => {
    const s = sh.current;
    setLiveFx(null);
    s.print(`${promptHtml(s.cwd)}\n<span class="pl">└─</span><span class="pu">${GHOST.on ? '#' : '$'}</span> ${esc(line)}`);
    if (line.trim()) { HIST.push(line); hi.current = -1; }
    for (const part of String(line).split('&&')) if (!runPipe(s, part.trim())) break;
    s.refresh();
  }, []);

  /* types a command like a person, then runs it */
  const type = useCallback(async (cmd: string) => {
    const el = input.current; if (!el) return;
    busyRef.current = true; setBusy(true);
    el.value = '';
    for (const c of cmd) { el.value += c; await sleep(prefersReducedMotion() ? 0 : 60); }
    await sleep(220); el.value = '';
    busyRef.current = false; setBusy(false);
    run(cmd);
  }, [run]);

  /* ---------- boot: systemd lines, login, two auto-typed commands, a tip ---------- */
  const booted = useRef(false);
  const boot = useCallback(async () => {
    const s = sh.current, d = getData(), RM = prefersReducedMotion();
    const lines = [
      `${S('green', '[  OK  ]')} Started ${S('text b', 'zsh')} on tty1`,
      `${S('green', '[  OK  ]')} Mounted ${S('text b', '/home/' + CONFIG.user)} (${d.repos.length} projects, ${d.posts.length} post${d.posts.length === 1 ? '' : 's'})`,
      `${S('green', '[  OK  ]')} Reached target ${S('text b', 'portfolio.target')}`,
      S('ov', '[    1.337000] ghost: hidden service started'),
      '',
    ];
    for (const l of lines) { s.print(l); await sleep(RM ? 0 : 160); }
    s.print(`${S('ov', CONFIG.host + ' login:')} guest  ${S('ov', '·')}  ${S('sub', 'this is a real shell. I will show you around, then it is yours.')}`);
    await sleep(500); await type('whoami'); await sleep(700); await type('neofetch');
    s.print(`\n${S('ov', '┌ tip ─────────────────────────────────────────────────────────')}\n${S('ov', '│')} Type a command, or click any ${K('highlighted', 'highlighted')} word.\n${S('ov', '│')} The buttons along the bottom are shortcuts.\n${S('ov', '│')} Not a terminal person? ${K('site', 'open the full site')}\n${S('ov', '└──────────────────────────────────────────────────────────────')}`);
    if (!isMobile()) input.current?.focus({ preventScroll: true });
  }, [type]);

  useEffect(() => {
    attachTheme(root.current);
    setTheme(currentTheme());
    if (GHOST.on) paintGhost(true);
    if (booted.current) return;
    booted.current = true;
    boot();
    return () => { attachTheme(null); };
  }, [boot]);

  /* keep the newest line in view */
  useLayoutEffect(() => { const sc = scroller.current; if (sc) sc.scrollTop = sc.scrollHeight; }, [lines, asking]);

  /* rotating placeholder hints */
  useEffect(() => {
    let i = 0;
    const id = setInterval(() => { if (!input.current?.value && !askRef.current) { const H = GHOST.on ? GHINTS : HINTS; setHint(H[i++ % H.length]); } }, 3200);
    return () => clearInterval(id);
  }, []);
  useEffect(() => { setHint(ghost ? GHINTS[0] : HINTS[HINTS.length - 1]); }, [ghost]);

  /* tmux clock */
  useEffect(() => {
    const f = () => setClock(new Date().toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit', timeZone: CONFIG.tz }));
    f(); const id = setInterval(f, 15000); return () => clearInterval(id);
  }, []);

  const onKey = (e: React.KeyboardEvent<HTMLInputElement>) => {
    const inp = e.currentTarget;
    if (busyRef.current) { e.preventDefault(); return; }
    if (e.key === 'Enter') {
      const v = inp.value; inp.value = '';
      const q = askRef.current;
      if (q) {
        setAsking(null);
        if (!q.secret) setLines((ls) => { const l = ls[ls.length - 1]; return l ? [...ls.slice(0, -1), { ...l, html: (l.html || '') + esc(v) }] : ls; });
        q.cb(v);
        return;
      }
      run(v);
    } else if (e.key === 'ArrowUp') {
      e.preventDefault(); if (!HIST.length) return;
      hi.current = hi.current < 0 ? HIST.length - 1 : Math.max(0, hi.current - 1); inp.value = HIST[hi.current];
    } else if (e.key === 'ArrowDown') {
      e.preventDefault(); if (hi.current < 0) return;
      hi.current++; if (hi.current >= HIST.length) { hi.current = -1; inp.value = ''; } else inp.value = HIST[hi.current];
    } else if (e.key === 'Tab') {
      e.preventDefault(); if (askRef.current) return;
      const r = complete(sh.current, inp.value); inp.value = r.value; if (r.list) sh.current.print(r.list);
    } else if (e.ctrlKey && e.key === 'l') {
      e.preventDefault(); sh.current.clear();
    } else if (e.ctrlKey && e.key === 'c') {
      e.preventDefault();
      if (askRef.current) { setAsking(null); inp.value = ''; sh.current.print('^C'); return; }
      sh.current.print(`${promptHtml(sh.current.cwd)}\n<span class="pl">└─</span><span class="pu">${GHOST.on ? '#' : '$'}</span> ${esc(inp.value)}^C`); inp.value = '';
    }
  };

  /* clicks on highlighted words run them */
  const onClick = (e: React.MouseEvent) => {
    const t = e.target as HTMLElement;
    const r = t.closest<HTMLElement>('[data-run]');
    if (r) { e.preventDefault(); if (!busyRef.current) run(r.dataset.run!); if (!isMobile()) input.current?.focus({ preventScroll: true }); return; }
    if (t.closest('a,button')) return;
    if (!getSelection()?.toString()) input.current?.focus({ preventScroll: true });
  };

  const chips = ghost ? GCHIPS : CHIPS;
  return (
    <section id="cli" ref={root} className={`term scr ${ghost ? 'ghosted' : ''}`} aria-label="Shell">
      <div className="tty" onClick={onClick}>
        <div className={`shell ${asking ? 'asking' : ''}`}>
          <div className="sscroll" ref={scroller}>
            <div className="sout" aria-live="polite">
              {lines.map((l) => l.fx
                ? <div key={l.id} className="art"><FxLine spec={l.fx} live={liveFx === l.id} /></div>
                : <div key={l.id} className={l.cls} dangerouslySetInnerHTML={{ __html: l.html || '' }} />)}
            </div>
            <div className="sin">
              <div className="ps" dangerouslySetInnerHTML={{ __html: promptHtml(cwd) }} />
              <div className="sline">
                <span className="pl">└─</span><span className="pu">{ghost ? '#' : '$'}</span>
                <input ref={input} type={asking?.secret ? 'password' : 'text'} placeholder={asking ? '' : hint} onKeyDown={onKey} readOnly={busy}
                  aria-label="Shell input" spellCheck={false} autoComplete="off" autoCapitalize="off" autoCorrect="off" />
              </div>
            </div>
          </div>
          <div className="chips">{chips.map((c) => <button key={c} data-run={c}>{c}</button>)}</div>
        </div>
      </div>
      <div className="tmux">
        <span className="tl">{ghost ? 'underground' : CONFIG.host}</span><span className="tw on">0:zsh*</span><span className="tw hm">{ghost ? '~' : short(cwd)}</span>
        <span className="sp" />
        <button className="tr" onClick={() => (location.hash = 'home')}>◍&nbsp;site</button>
        <button className="tr" onClick={() => (location.hash = 'start')}>⏻&nbsp;exit</button>
        <span className="tr hm">{ghost ? 'ghost' : theme}</span>
        <span className="tr">{clock}</span>
      </div>
      <div id="notes">{notes.map((n) => <div key={n.id} className="note"><b>{n.t}</b>{n.b}</div>)}</div>
      {overlay === 'matrix' && <Matrix color={themeColor} onClose={() => setOverlay(null)} />}
      {overlay === 'panic' && <Panic onClose={() => { setOverlay(null); location.hash = 'start'; }} />}
      {tree && <GrowTree onDone={() => { const d = tree.done; setTree(null); d?.(); setTimeout(() => input.current?.focus({ preventScroll: true }), 0); }} />}
    </section>
  );
}
