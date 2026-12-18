/**
 * grow.js: the reveal after a successful ssh login.
 * A seeded 3D tree is projected on a 2D canvas and grows in four stages:
 *   skeleton (green wire) → wood → crimson blossoms labelled with my hidden work → falling petals
 * while the code that "grows" it is typed underneath.
 */
import { fontFamily } from '../ascii/mosaic';
import { prefersReducedMotion } from '../format';

type V3 = [number, number, number];
export type TreeEls = { canvas: HTMLCanvasElement; pre: HTMLElement; timer: HTMLElement; progress: HTMLElement; stages: HTMLElement[] };

export const TREE_SECONDS = 14.5;

export function runTree(els: TreeEls, labels: string[], onEnd: () => void) {
  const { canvas: cv, pre, timer: tm, progress: pg, stages } = els;
  const ctx = cv.getContext('2d')!;
  const RM = prefersReducedMotion();
  let seed = 1337;
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;

  /* ---- the tree: seeded, so it is the same tree every time ---- */
  const B: { a: V3; b: V3; d: number }[] = [], LEAF: V3[] = [];
  const grow = (p: V3, d: V3, len: number, depth: number) => {
    const e: V3 = [p[0] + d[0] * len, p[1] + d[1] * len, p[2] + d[2] * len];
    B.push({ a: p, b: e, d: depth });
    if (depth >= 8) { LEAF.push(e); return; }
    const n = depth < 1 ? 2 : 2 + (rnd() < 0.4 ? 1 : 0);
    for (let i = 0; i < n; i++) {
      const th = rnd() * 6.283 + i * 2.1, sp = (depth < 2 ? 0.45 : 1) * (0.7 + rnd() * 0.5);
      let v: V3 = [d[0] * 0.5 + Math.cos(th) * sp, d[1] * 0.5 + (depth < 2 ? 0.7 : 0.05), d[2] * 0.5 + Math.sin(th) * sp];
      const m = Math.hypot(...v); v = v.map((x) => x / m) as V3;
      grow(e, v, len * (0.7 + rnd() * 0.1), depth + 1);
    }
  };
  grow([0, 0, 0], [0, 1, 0], 1.05, 0);
  let MR = 0, MY = 0;
  B.forEach((b) => { MR = Math.max(MR, Math.hypot(b.b[0], b.b[2])); MY = Math.max(MY, b.b[1]); });
  const SH = ['#ff2a4f', '#ff4d6d', '#c9184a', '#ff758f', '#ffb3c1', '#e5383b'];
  const BL = LEAF.flatMap((e) => [0, 1, 2].map(() => ({ p: [e[0] + (rnd() - 0.5) * 0.42, e[1] + (rnd() - 0.5) * 0.3, e[2] + (rnd() - 0.5) * 0.42] as V3, c: SH[(rnd() * SH.length) | 0], t: rnd(), r: 0.6 + rnd() * 1.1 })));
  const ROCK = [...Array(9)].map((_, i) => { const a = (i / 9) * 6.283 + rnd(); return [Math.cos(a) * (0.3 + rnd() * 0.35), 0, Math.sin(a) * (0.3 + rnd() * 0.35), 0.025 + rnd() * 0.03]; });
  const tops = [...LEAF].sort((a, b) => b[1] - a[1]), LAB: { p: V3; t: string }[] = [];
  for (const l of tops) {
    if (LAB.length >= Math.min(7, labels.length)) break;
    if (LAB.every((o) => Math.hypot(o.p[0] - l[0], o.p[2] - l[2], o.p[1] - l[1]) > 0.75)) LAB.push({ p: l, t: labels[LAB.length] });
  }

  /* ---- the code panel, typed in sync with the stages ---- */
  const CODE: [string, number][] = [["import { fork } from 'kernel'", 0.2], ['', 0.3], ['function grow(pid, dir, len, depth) {', 0.7], ['  const end = pid.pos.add(dir.scale(len))', 1.3], ['  branches.push({ pid, end, depth })       // skeleton', 2.0], ['  if (depth > 7) return ideas.push(end)', 2.6], ['  for (let i = 0; i < 2 + (rand() < .4); i++)', 3.2], ['    grow(fork(end), bend(dir, .6), len * .76, depth + 1)', 3.9], ['}', 4.1], ['grow(init, UP, 1.0, 0)                     // pid 1', 4.6], ["tree.wood({ bark: '#4a3426' })             // wood", 6.6], ['tree.bloom({ reds: SHADES, n: ' + BL.length + ' })      // ideas', 9.6], ['wind.scatter(petals, { fall: true })       // let go', 12.2]];
  const hl = (l: string) => l.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
    .replace(/(\/\/.*)$/, '<span class="gc">$1</span>').replace(/('[^']*')/g, '<span class="gs">$1</span>')
    .replace(/\b(import|from|function|const|let|for|if|return)\b/g, '<span class="gk">$1</span>').replace(/\b(\d+\.?\d*|\.\d+)\b/g, '<span class="gn">$1</span>');

  const PET: { p: V3; v: V3; c: string; l: number }[] = [];
  let W = 0, H = 0, t0 = 0, raf = 0, done = false, lastE = 0;
  const font = fontFamily('--font-jet');
  const size = () => { const dpr = Math.min(2, devicePixelRatio || 1); W = cv.clientWidth; H = cv.clientHeight; cv.width = W * dpr; cv.height = H * dpr; ctx.setTransform(dpr, 0, 0, dpr, 0, 0); };
  size(); addEventListener('resize', size);
  const lerp = (a: number, b: number, k: number) => a + (b - a) * k;
  const mix = (c1: string, c2: string, k: number) => { const p = (h: string) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16)); const A = p(c1), Bc = p(c2); return `rgb(${A.map((v, i) => Math.round(lerp(v, Bc[i], k))).join(',')})`; };

  function frame(now: number) {
    raf = 0; if (done) return; if (!t0) t0 = now;
    const e = RM ? TREE_SECONDS : (now - t0) / 1000, dt = Math.min(0.05, e - lastE); lastE = e;
    const ang = e * 0.22 + 0.6, ca = Math.cos(ang), sa = Math.sin(ang), D = 7, S = Math.min((W * 0.4) / (MR + 0.3), (H * 0.8) / (MY + 0.3)), cy = H * 0.9;
    const P = (v: number[]) => { const x = v[0] * ca - v[2] * sa, z = v[0] * sa + v[2] * ca, k = D / (D + z); return [W / 2 + x * S * k, cy - v[1] * S * k, k]; };
    ctx.globalCompositeOperation = 'source-over'; ctx.fillStyle = '#050304'; ctx.fillRect(0, 0, W, H);
    const sk = Math.min(1, e / 4.4), wood = Math.max(0, Math.min(1, (e - 4.6) / 2.2)), bloom = Math.max(0, Math.min(1, (e - 7) / 2.8)), petal = e > 9.8;
    /* ground */
    ctx.save(); ctx.translate(W / 2, cy); ctx.scale(1, 0.24);
    const gr = ctx.createRadialGradient(0, 0, 0, 0, 0, S * 2.2);
    gr.addColorStop(0, wood > 0 ? `rgba(70,14,22,${0.55 * wood})` : 'rgba(0,0,0,0)'); gr.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = gr; ctx.beginPath(); ctx.arc(0, 0, S * 2.2, 0, 6.283); ctx.fill();
    ctx.strokeStyle = `rgba(57,255,136,${0.55 * (1 - wood)})`; ctx.lineWidth = 1.5 / 0.24; ctx.beginPath(); ctx.arc(0, 0, S * 1.25, 0, 6.283); ctx.stroke(); ctx.restore();
    ROCK.forEach((r) => { const [x, y, k] = P(r); ctx.fillStyle = wood > 0 ? mix('#39ff88', '#3a2a30', wood) : 'rgba(57,255,136,.5)'; ctx.globalAlpha = Math.min(1, sk * 2); ctx.beginPath(); ctx.ellipse(x, y, r[3] * S * k * 1.6, r[3] * S * k, 0, 0, 6.283); ctx.fill(); ctx.globalAlpha = 1; });
    /* branches: glow pass, then the line */
    const vis = (b: { d: number }) => Math.max(0, Math.min(1, sk * 9 - b.d));
    for (const pass of [0, 1]) {
      ctx.globalCompositeOperation = wood < 1 && pass === 0 ? 'lighter' : 'source-over';
      for (const b of B) {
        const v = vis(b); if (v <= 0) continue;
        const A = P(b.a), Bp = P(b.b.map((x, i) => lerp(b.a[i], x, v))), th = Math.max(0.6, ((9 - b.d) * 0.62 * S) / 110);
        if (pass === 0) { if (wood >= 1) continue; ctx.strokeStyle = `rgba(57,255,136,${0.13 * (1 - wood)})`; ctx.lineWidth = th * 3 + 3; }
        else { ctx.strokeStyle = wood > 0 ? mix('#8affb8', '#4a3426', wood) : 'rgba(138,255,184,.9)'; ctx.lineWidth = lerp(1, th * 1.4, wood); }
        ctx.beginPath(); ctx.moveTo(A[0], A[1]); ctx.lineTo(Bp[0], Bp[1]); ctx.stroke();
      }
    }
    /* blossoms + labels */
    if (bloom > 0) {
      ctx.globalCompositeOperation = 'lighter';
      for (const b of BL) { if (b.t > bloom) continue; const [x, y, k] = P(b.p), r = (b.r * k * S) / 90; ctx.fillStyle = b.c; ctx.globalAlpha = 0.85; ctx.fillRect(x - r, y - r, r * 2, r * 2); ctx.globalAlpha = 0.08; ctx.beginPath(); ctx.arc(x, y, r * 5, 0, 6.283); ctx.fill(); }
      ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over';
      if (bloom > 0.6 && W > 420) {
        ctx.font = `500 ${Math.max(10, Math.min(12, W / 60))}px ${font}`; ctx.textBaseline = 'middle';
        const pts = LAB.map((l) => ({ l, q: P(l.p) }));
        const L0 = pts.filter((o) => o.q[0] < W / 2).sort((a, b) => a.q[1] - b.q[1]), R0 = pts.filter((o) => o.q[0] >= W / 2).sort((a, b) => a.q[1] - b.q[1]);
        const top = cy - MY * S * 1.02, bot = cy - MY * S * 0.55;
        ([[L0, -1], [R0, 1]] as const).forEach(([arr, side]) => arr.forEach((o, j) => {
          const i = LAB.indexOf(o.l), a = Math.min(1, (bloom - 0.6) * 3 - i * 0.08); if (a <= 0) return;
          const lx = W / 2 + side * (MR * S + 40), ly = top + (bot - top) * (arr.length > 1 ? j / (arr.length - 1) : 0.5);
          ctx.globalAlpha = a; ctx.strokeStyle = 'rgba(255,59,92,.6)'; ctx.lineWidth = 1;
          ctx.beginPath(); ctx.moveTo(o.q[0], o.q[1]); ctx.lineTo(lx - side * 14, ly); ctx.lineTo(lx, ly); ctx.stroke();
          ctx.fillStyle = '#ff3b5c'; ctx.beginPath(); ctx.arc(o.q[0], o.q[1], 2.2, 0, 6.283); ctx.fill();
          ctx.fillStyle = '#ffc2cd'; ctx.textAlign = side < 0 ? 'right' : 'left'; ctx.fillText(o.l.t, lx + side * 6, ly); ctx.globalAlpha = 1;
        }));
      }
    }
    /* petals */
    if (petal) {
      for (let i = 0; i < (W < 500 ? 2 : 4); i++) { const b = BL[(Math.random() * BL.length) | 0]; PET.push({ p: [...b.p] as V3, v: [(Math.random() - 0.5) * 0.2, -0.15 - Math.random() * 0.2, (Math.random() - 0.5) * 0.2], c: b.c, l: 1 }); }
      ctx.globalCompositeOperation = 'lighter';
      for (let i = PET.length - 1; i >= 0; i--) {
        const q = PET[i]; q.p[0] += (q.v[0] + 0.12) * dt; q.p[1] += q.v[1] * dt; q.p[2] += q.v[2] * dt;
        if (q.p[1] < 0) { q.p[1] = 0; q.l -= dt * 0.5; }
        if (q.l <= 0) { PET.splice(i, 1); continue; }
        const [x, y, k] = P(q.p); ctx.globalAlpha = Math.max(0, q.l) * 0.9; ctx.fillStyle = q.c; ctx.fillRect(x, y, 2 * k, 2 * k);
      }
      ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over';
    }
    /* code panel + status */
    const lines: string[] = [];
    for (let i = 0; i < CODE.length; i++) {
      const [txt, at] = CODE[i], st = i ? CODE[i - 1][1] : 0;
      if (e >= at) { lines.push(hl(txt)); continue; }
      if (e > st) { const n = Math.floor(txt.length * Math.min(1, (e - st) / Math.max(0.2, at - st))); lines.push(hl(txt.slice(0, n)) + '<span class="gcar">▍</span>'); }
      break;
    }
    pre.innerHTML = lines.map((l, i) => `<span class="gln">${String(i + 1).padStart(2)}</span>${l}`).join('\n');
    const stage = e < 4.6 ? 0 : e < 7 ? 1 : e < 9.8 ? 2 : 3;
    stages.forEach((s, i) => s.classList.toggle('on', i <= stage));
    tm.textContent = '00:' + String(Math.min(99, Math.floor(e))).padStart(2, '0');
    pg.style.width = Math.min(100, (e / TREE_SECONDS) * 100) + '%';
    if (e >= TREE_SECONDS + 1.2) { stop(); onEnd(); return; }
    raf = requestAnimationFrame(frame);
  }
  function stop() { done = true; cancelAnimationFrame(raf); removeEventListener('resize', size); }
  raf = requestAnimationFrame(frame);
  return { stop };
}
