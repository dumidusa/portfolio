import { mosaic, paintCells, fontFamily, type Mosaic } from './mosaic';
import { prefersReducedMotion } from '../format';

const AGLY = '@#%*+=-:.$&?/\\|<>{}[]01';

/**
 * Hero portrait: rows of characters are rasterised top to bottom,
 * then the real photo is decoded over them with a scan line.
 */
export function heroRender(cv: HTMLCanvasElement, asc: HTMLImageElement, photo: HTMLImageElement, onStage: (s: string) => void) {
  const ctx = cv.getContext('2d')!;
  let raf = 0, t0 = 0, g: Mosaic, R = { x: 0, y: 0, w: 0, h: 0 }, W = 0, H = 0, done = false, alive = true;
  const T1 = 1800, T2 = 2300, T3 = 3500, font = fontFamily('--font-mono');

  function layout() {
    const dpr = Math.min(2, devicePixelRatio || 1);
    W = cv.clientWidth; H = cv.clientHeight; if (!W || !H) return false;
    cv.width = W * dpr; cv.height = H * dpr; ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const ia = photo.naturalWidth / photo.naturalHeight; let w = W, h = W / ia; if (h > H) { h = H; w = H * ia; }
    R = { x: (W - w) / 2, y: (H - h) / 2, w, h };
    g = mosaic(asc, w < 360 ? 70 : w < 470 ? 92 : 110);
    return true;
  }
  function ascii(rows: number, scan?: boolean) {
    const cw = R.w / g.cols, chh = R.h / g.rows, lim = paintCells(ctx, g, R.x, R.y, cw, chh, rows, 'color', font);
    if (scan && lim < g.rows) {
      ctx.fillStyle = 'rgba(136,192,208,.12)'; ctx.fillRect(R.x, R.y + lim * chh, R.w, chh);
      ctx.fillStyle = '#88C0D0'; ctx.font = `700 ${chh * 0.98}px ${font}`;
      for (let c = 0; c < g.cols; c++) {
        if (g.ch[lim * g.cols + c] === ' ' && Math.random() < 0.85) continue;
        ctx.fillText(AGLY[(Math.random() * AGLY.length) | 0], R.x + c * cw, R.y + lim * chh);
      }
    }
  }
  const photoAll = () => { ctx.clearRect(0, 0, W, H); ctx.drawImage(photo, R.x, R.y, R.w, R.h); };
  function frame(t: number) {
    raf = 0; if (!alive) return; if (!t0) t0 = t;
    const e = t - t0; ctx.clearRect(0, 0, W, H);
    if (e < T1) { const k = e / T1; ascii(g.rows * k, true); onStage(`rasterizing ${g.cols}×${g.rows} chars · ${Math.round(k * 100)}%`); }
    else if (e < T2) { ascii(g.rows); onStage(`${(g.cols * g.rows).toLocaleString()} cells drawn · decoding photo`); }
    else if (e < T3) {
      const k = (e - T2) / (T3 - T2), q = k < 0.5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2, y = R.y + R.h * q;
      ascii(g.rows);
      ctx.save(); ctx.beginPath(); ctx.rect(R.x, R.y, R.w, y - R.y); ctx.clip(); ctx.clearRect(R.x, R.y, R.w, y - R.y); ctx.drawImage(photo, R.x, R.y, R.w, R.h); ctx.restore();
      const gr = ctx.createLinearGradient(0, y - 22, 0, y); gr.addColorStop(0, 'rgba(136,192,208,0)'); gr.addColorStop(1, 'rgba(136,192,208,.32)');
      ctx.fillStyle = gr; ctx.fillRect(R.x, y - 22, R.w, 22); ctx.fillStyle = '#88C0D0'; ctx.fillRect(R.x, y - 1, R.w, 1.5);
      onStage(`decoding photo · ${Math.round(k * 100)}%`);
    } else { photoAll(); done = true; onStage(`done · ${g.cols}×${g.rows} chars → ${photo.naturalWidth}×${photo.naturalHeight} photo`); return; }
    raf = requestAnimationFrame(frame);
  }
  function play() {
    if (!layout()) return; cancelAnimationFrame(raf); done = false; t0 = 0;
    if (prefersReducedMotion()) { photoAll(); done = true; onStage('photo'); return; }
    raf = requestAnimationFrame(frame);
  }
  const ro = new ResizeObserver(() => { if (done && layout()) photoAll(); });
  ro.observe(cv);
  const noMenu = (e: Event) => e.preventDefault();
  cv.addEventListener('contextmenu', noMenu);
  play();
  return { play, stop() { alive = false; cancelAnimationFrame(raf); ro.disconnect(); cv.removeEventListener('contextmenu', noMenu); } };
}
