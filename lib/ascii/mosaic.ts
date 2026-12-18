import { FACE } from '../data/face';

/** canvas can't use a CSS variable, so read the real font family that next/font generated */
export function fontFamily(cssVar: string, fallback = 'ui-monospace, monospace') {
  if (typeof window === 'undefined') return fallback;
  const v = getComputedStyle(document.documentElement).getPropertyValue(cssVar).trim();
  return v ? `${v}, ${fallback}` : fallback;
}

const imgCache = new Map<string, Promise<HTMLImageElement | null>>();
export const loadImg = (src: string) => {
  if (!imgCache.has(src))
    imgCache.set(src, new Promise((r) => { const i = new Image(); i.onload = () => r(i); i.onerror = () => r(null); i.src = src; }));
  return imgCache.get(src)!;
};

export type Mosaic = { cols: number; rows: number; ch: string[]; col: string[]; fill: string[]; lv: Float32Array; aspect: number };

/** Mosaic ASCII: each cell keeps the photo's colour, a faint fill behind, and a glyph picked by brightness. */
const MRAMP = '.:-=+*cxoaeszXZOQ#%&@MW';
export function mosaic(img: HTMLImageElement, cols: number, aspect = 0.56): Mosaic {
  const iw = img.naturalWidth, ih = img.naturalHeight, rows = Math.max(1, Math.round(((cols * ih) / iw) * aspect));
  const c = document.createElement('canvas'); c.width = cols; c.height = rows;
  const x = c.getContext('2d', { willReadFrequently: true })!; x.drawImage(img, 0, 0, cols, rows);
  const d = x.getImageData(0, 0, cols, rows).data, n = cols * rows;
  const ch = new Array<string>(n), col = new Array<string>(n), fill = new Array<string>(n), lv = new Float32Array(n);
  for (let p = 0; p < n; p++) {
    const r = d[p * 4], g = d[p * 4 + 1], b = d[p * 4 + 2];
    if (Math.max(r, g, b) < 16) { ch[p] = ' '; continue; }
    const l = (0.2126 * r + 0.7152 * g + 0.0722 * b) / 255; lv[p] = l;
    ch[p] = MRAMP[Math.min(MRAMP.length - 1, Math.floor(l * MRAMP.length))];
    col[p] = `rgb(${Math.min(255, r * 1.15 + 20) | 0},${Math.min(255, g * 1.15 + 20) | 0},${Math.min(255, b * 1.15 + 20) | 0})`;
    fill[p] = `rgb(${(11 + (r - 11) * 0.38) | 0},${(13 + (g - 13) * 0.38) | 0},${(17 + (b - 17) * 0.38) | 0})`;
  }
  return { cols, rows, ch, col, fill, lv, aspect };
}

/** paint rows [0, rowsMax) of a mosaic; returns how many rows were painted */
export function paintCells(x: CanvasRenderingContext2D, m: Mosaic, ox: number, oy: number, cw: number, chh: number, rowsMax: number | null, mode: 'color' | 'mono', font: string) {
  const lim = Math.min(m.rows, rowsMax == null ? m.rows : Math.floor(rowsMax));
  if (mode !== 'mono')
    for (let r = 0; r < lim; r++) for (let c = 0; c < m.cols; c++) {
      const p = r * m.cols + c; if (m.ch[p] === ' ') continue;
      x.fillStyle = m.fill[p]; x.fillRect(ox + c * cw, oy + r * chh, cw + 0.35, chh + 0.35);
    }
  x.font = `700 ${chh * 0.98}px ${font}`; x.textBaseline = 'top';
  for (let r = 0; r < lim; r++) for (let c = 0; c < m.cols; c++) {
    const p = r * m.cols + c; if (m.ch[p] === ' ') continue;
    x.fillStyle = mode === 'mono' ? `rgba(236,239,244,${0.3 + 0.7 * m.lv[p]})` : m.col[p];
    x.fillText(m.ch[p], ox + c * cw, oy + r * chh);
  }
  return lim;
}

/** draw a whole mosaic into a canvas that is as wide as its box; sets its height */
export function drawMosaic(cv: HTMLCanvasElement, img: HTMLImageElement, cols: number, mode: 'color' | 'mono') {
  const m = mosaic(img, cols), W = cv.clientWidth || 480, cw = W / m.cols, chh = cw / m.aspect, H = Math.round(chh * m.rows);
  const dpr = Math.min(2.5, devicePixelRatio || 1);
  cv.style.height = H + 'px'; cv.width = W * dpr; cv.height = H * dpr;
  const x = cv.getContext('2d')!; x.setTransform(dpr, 0, 0, dpr, 0, 0); x.clearRect(0, 0, W, H);
  paintCells(x, m, 0, 0, cw, chh, null, mode, fontFamily('--font-mono'));
  return m;
}

/** the hand-tuned 40-column face (same as the terminal's neofetch) */
export function drawFace(cv: HTMLCanvasElement) {
  const rows = FACE.filter((r, i) => i > 0 || r[0]), cols = Math.max(...rows.map((r) => r[0].length));
  const W = cv.clientWidth || 480, cw = W / cols, chh = cw / 0.56, H = Math.round(chh * rows.length), dpr = Math.min(2, devicePixelRatio || 1);
  cv.style.height = H + 'px'; cv.width = W * dpr; cv.height = H * dpr;
  const x = cv.getContext('2d')!; x.setTransform(dpr, 0, 0, dpr, 0, 0); x.clearRect(0, 0, W, H);
  x.font = `600 ${chh * 1.02}px ${fontFamily('--font-mono')}`; x.textBaseline = 'top';
  rows.forEach(([t, c], r) => {
    for (let i = 0; i < t.length; i++) {
      if (t[i] === ' ') continue;
      const h = c.slice(i * 6, i * 6 + 6);
      x.fillStyle = /^[0-9a-f]{6}$/i.test(h) && h !== '000000' ? '#' + h : '#D8DEE9';
      x.fillText(t[i], i * cw, r * chh);
    }
  });
  return { cols, rows: rows.length };
}

/** Terminal portrait: brightness → ramp, colour lifted from the photo. */
export function grid(img: HTMLImageElement, cols: number, crop = [0, 0, 1, 1], ramp = ' .:-=+*#%@', aspect = 0.5) {
  const [sx, sy, sw, sh] = crop, iw = img.naturalWidth, ih = img.naturalHeight, W = iw * sw, H = ih * sh, rows = Math.max(1, Math.round(((cols * H) / W) * aspect));
  const c = document.createElement('canvas'); c.width = cols; c.height = rows;
  const x = c.getContext('2d', { willReadFrequently: true })!; x.drawImage(img, iw * sx, ih * sy, W, H, 0, 0, cols, rows);
  const d = x.getImageData(0, 0, cols, rows).data, n = cols * rows, lum = new Float32Array(n);
  for (let p = 0; p < n; p++) lum[p] = 0.2126 * d[p * 4] + 0.7152 * d[p * 4 + 1] + 0.0722 * d[p * 4 + 2];
  const fg = Array.from(lum).filter((v) => v > 8).sort((a, b) => a - b);
  const lo = fg.length ? fg[(fg.length * 0.03) | 0] : 0, hi = fg.length ? fg[(fg.length * 0.985) | 0] : 255, sp = Math.max(1, hi - lo);
  const ch = new Array<string>(n), col = new Array<string | null>(n);
  for (let p = 0; p < n; p++) {
    if (lum[p] <= 8) { ch[p] = ' '; col[p] = null; continue; }
    let v = Math.min(1, Math.max(0, (lum[p] - lo) / sp)); v = 0.1 + 0.9 * v;
    ch[p] = ramp[Math.min(ramp.length - 1, 1 + Math.floor(v * (ramp.length - 1)))];
    const r = d[p * 4], g = d[p * 4 + 1], b = d[p * 4 + 2], m = Math.max(r, g, b, 1), k = (140 + 115 * v) / m;
    col[p] = `rgb(${Math.min(255, r * k) | 0},${Math.min(255, g * k) | 0},${Math.min(255, b * k) | 0})`;
  }
  return { cols, rows, ch, col };
}
