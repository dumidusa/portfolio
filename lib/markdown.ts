import { esc } from './format';

/**
 * Small, safe markdown renderer for READMEs and posts.
 * Everything is escaped first; only https links and images survive.
 * base: where relative images resolve; linkBase: where relative links resolve.
 */
export function md(s: string, base?: string, linkBase?: string): string {
  const out: string[] = [];
  const lines = String(s).replace(/\r/g, '').replace(/<!--[\s\S]*?-->/g, '').split('\n');
  let i = 0;
  const url = (u: string, lb?: string) => {
    u = u.trim().split(/\s+/)[0];
    if (/^https:\/\//.test(u)) return u;
    const b = lb || base;
    if (b && !/^[a-z]+:/i.test(u) && !u.startsWith('#')) return b + u.replace(/^\.?\//, '');
    return null;
  };
  const inl = (t: string) => {
    let x = esc(t);
    x = x.replace(/!\[([^\]]*)\]\(([^)]+)\)/g, (_m, a, u) => {
      const v = url(u.replace(/&amp;/g, '&'));
      return v && !/shields\.io|badge/i.test(v) ? `<img src="${esc(v)}" alt="${a}" loading="lazy">` : '';
    });
    x = x.replace(/\[\]\([^)]*\)/g, '');
    x = x.replace(/\[([^\]]+)\]\(([^)]+)\)/g, (_m, a, u) => {
      const v = url(u.replace(/&amp;/g, '&'), linkBase);
      return v ? `<a href="${esc(v)}" target="_blank" rel="noopener">${a}</a>` : a;
    });
    return x
      .replace(/`([^`]+)`/g, '<code>$1</code>')
      .replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>')
      .replace(/(^|\s)\*([^*\s][^*]*)\*/g, '$1<em>$2</em>');
  };
  while (i < lines.length) {
    const l = lines[i];
    if (/^\s*```/.test(l)) {
      const b: string[] = []; i++;
      while (i < lines.length && !/^\s*```/.test(lines[i])) b.push(lines[i++]);
      i++; out.push(`<pre>${esc(b.join('\n'))}</pre>`); continue;
    }
    const hm = l.match(/^(#{1,6})\s+(.*)/);
    if (hm) { const n = Math.min(3, hm[1].length); out.push(`<h${n}>${inl(hm[2].replace(/#+\s*$/, ''))}</h${n}>`); i++; continue; }
    if (/^\s*([-*+]|\d+\.)\s+/.test(l)) {
      const b: string[] = [];
      while (i < lines.length && /^\s*([-*+]|\d+\.)\s+/.test(lines[i])) b.push(`<li>${inl(lines[i++].replace(/^\s*([-*+]|\d+\.)\s+(\[[ x]\]\s*)?/, ''))}</li>`);
      out.push(`<ul>${b.join('')}</ul>`); continue;
    }
    if (/^>\s?/.test(l)) {
      const b: string[] = [];
      while (i < lines.length && /^>\s?/.test(lines[i])) b.push(lines[i++].replace(/^>\s?/, ''));
      out.push(`<blockquote>${inl(b.join(' '))}</blockquote>`); continue;
    }
    if (/^\|.*\|\s*$/.test(l)) {
      const rows: string[] = [];
      while (i < lines.length && /^\|.*\|\s*$/.test(lines[i])) rows.push(lines[i++]);
      const cells = (r: string) => r.trim().slice(1, -1).split('|').map((c) => c.trim());
      const body = rows.filter((r, k) => k !== 1 || !/^[\s|:-]+$/.test(r));
      out.push(`<table>${body.map((r, k) => `<tr>${cells(r).map((c) => (k === 0 ? `<th>${inl(c)}</th>` : `<td>${inl(c)}</td>`)).join('')}</tr>`).join('')}</table>`);
      continue;
    }
    if (/^\s*(-{3,}|\*{3,})\s*$/.test(l) || /^\s*<.*>\s*$/.test(l) || !l.trim()) { i++; continue; }
    const b: string[] = [];
    while (i < lines.length && lines[i].trim() && !/^(#{1,6}\s|\s*([-*+]|\d+\.)\s|\s*```|>|\|)/.test(lines[i]) && !/^\s*<.*>\s*$/.test(lines[i])) b.push(lines[i++]);
    if (b.length) { const t = inl(b.join(' ')).trim(); if (t) out.push(`<p>${t}</p>`); } else i++;
  }
  return out.join('');
}

/** first real image in a README (skips badges), for project previews */
export function firstImage(s: string, base?: string) {
  const re = /!\[[^\]]*\]\(([^)\s]+)[^)]*\)|<img[^>]+src=["']([^"']+)["']/g;
  let m: RegExpExecArray | null;
  while ((m = re.exec(s))) {
    const u = m[1] || m[2];
    if (/shields\.io|badge|\.svg(\?|$)/i.test(u)) continue;
    if (/^https:\/\//.test(u)) return u;
    if (base && !/^[a-z]+:/i.test(u)) return base + u.replace(/^\.?\//, '');
  }
  return null;
}

export function frontmatter(txt: string) {
  const m = txt.match(/^---\n([\s\S]*?)\n---\n?/);
  const meta: Record<string, string> = {};
  if (m) m[1].split('\n').forEach((l) => { const k = l.indexOf(':'); if (k > 0) meta[l.slice(0, k).trim()] = l.slice(k + 1).trim().replace(/^["']|["']$/g, ''); });
  return { meta, body: m ? txt.slice(m[0].length) : txt };
}
