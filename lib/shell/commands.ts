import { CONFIG, asset } from '../config';
import { esc, agoShort, fmtDate, lev } from '../format';
import { md } from '../markdown';
import { getData, langStats, loadRepoResource } from '../store';
import { rawBase, blobBase, weeklyCommits } from '../github';
import { SNAPSHOT_DATE, type Repo } from '../data/repos';
import type { Post } from '../data/posts';
import { ABOUT_MD, NOW, TERM_SKILLS, TIMELINE } from '../data/profile';
import { FACE } from '../data/face';
import { NFT } from '../data/nft';
import { FX, GALLERY } from '../ascii/fx';
import { grid, loadImg } from '../ascii/mosaic';
import { PAL, applyTheme, currentTheme } from './themes';
import { GHOST, HOME, ghostLocked, lsPerm } from './ghost-state';
import { downloadResume, openUrl } from '../resume';
import blob from './ghost-blob.json';

/* ================= what a command can do to the terminal ================= */
export type LineHandle = { set(html: string): void };
export type FxSpec = { fx: string } | { art: string };
export interface Sh {
  cwd: string;
  print(html: string, cls?: string): LineHandle;
  printFx(spec: FxSpec): void;
  clear(): void;
  ask(label: string, secret: boolean, cb: (v: string) => void): void;
  /** px width of the output, to size ASCII art */
  width(): number;
  go(where: 'site' | 'start'): void;
  overlay(kind: 'matrix' | 'panic'): void;
  grow(onDone?: () => void): void;
  notify(title: string, body: string): void;
  reboot(): void;
  /** re-render prompt, chips and colours after ghost mode changes */
  refresh(): void;
}
export type Result = string | { h: string; cls?: string } | null;
export type Cmd = (args: string[], sh: Sh, stdin?: string[] | null) => Result;

/* ================= output helpers ================= */
export const S = (c: string, t: unknown) => `<span class="${c}">${esc(t)}</span>`;
export const K = (cmd: string, label?: string) => `<button class="k" data-run="${esc(cmd)}">${esc(label || cmd)}</button>`;
export const A = (u: string, l?: string) => (/^https:\/\//.test(u) ? `<a href="${esc(u)}" target="_blank" rel="noopener">${esc(l || u)}</a>` : esc(l || u));
const linkify = (h: string) => h.replace(/https:\/\/[^\s<"')]+/g, (u) => `<a href="${u}" target="_blank" rel="noopener">${u}</a>`);
export const T = (s: string) => linkify(esc(s));
export const toText = (h: string) => { const d = document.createElement('div'); d.innerHTML = h; return d.textContent || ''; };
export const pad = (s: string, n: number) => s + ' '.repeat(Math.max(0, n - s.length));
export const fail = (m: string): never => { throw new Error(m); };

const GH = CONFIG.github;
const LANGC: Record<string, string> = { Go: 'sapph', TypeScript: 'blue', JavaScript: 'yellow', Shell: 'green', Python: 'lav', Solidity: 'mauve', CSS: 'pink', HTML: 'red', Rust: 'peach', Dockerfile: 'teal', HCL: 'mauve', SCSS: 'pink', Makefile: 'peach' };
export const lcol = (l: string | null) => `var(--${(l && LANGC[l]) || 'ov'})`;
const repos = () => getData().repos;
const posts = () => getData().posts;
const stars = () => repos().reduce((a, r) => a + (r.stars || 0), 0);
const repoSrc = () => (getData().repoSource === 'live' ? 'live from GitHub' : 'saved copy · ' + SNAPSHOT_DATE);
const findRepo = (q: string) => repos().find((x) => x.name.toLowerCase() === q.toLowerCase()) || repos().find((x) => x.name.toLowerCase().includes(q.toLowerCase()));
const postBody = (p: Post) => p.md || '';

export const HIST: string[] = [];
export const CHIPS = ['whoami', 'projects', 'activity', 'blog', 'resume', 'skills', 'contact', 'neofetch', 'ascii list', 'help'];
export const HINTS = ['try: projects', 'try: blog', 'try: cat about.md', 'try: projects go', 'try: ls pictures', 'try: theme gruvbox', 'try: cmatrix', 'try: help'];

/* my portrait for `ascii`, loaded once in the browser */
let ME: HTMLImageElement | null = null;
if (typeof window !== 'undefined') loadImg(asset('images/me-ascii.jpg')).then((i) => { ME = i; });

const FACEW = Math.max(...FACE.map((r) => r[0].length)) + 3;
const faceHtml = (i: number, w: number) => {
  const r = FACE[i]; if (!r) return ' '.repeat(w);
  const [t, c] = r; let o = '';
  for (let j = 0; j < t.length; j++) o += t[j] === ' ' ? ' ' : `<span style="color:#${c.slice(j * 6, j * 6 + 6)}">${esc(t[j])}</span>`;
  return o + ' '.repeat(Math.max(0, w - t.length));
};

/* ================= virtual filesystem ================= */
type FNode = { t: 'd'; c: Record<string, FNode> } | { t: 'f'; v: any };
let FS: FNode = { t: 'd', c: {} };
let fsFor: unknown = null;
function buildFS() {
  const root: FNode = { t: 'd', c: {} };
  const mk = (path: string, v?: any) => {
    const ps = path.split('/').filter(Boolean); let n: any = root;
    ps.forEach((p, i) => { if (i === ps.length - 1 && v !== undefined) n.c[p] = { t: 'f', v }; else { n.c[p] = n.c[p] || { t: 'd', c: {} }; n = n.c[p]; } });
  };
  mk(HOME + '/about.md', ABOUT_MD);
  mk(HOME + '/contact.txt', () => [`github    ${GH}`, CONFIG.email && `email     ${CONFIG.email}`, CONFIG.linkedin && `linkedin  ${CONFIG.linkedin}`, `location  ${CONFIG.location}`].filter(Boolean).join('\n'));
  repos().forEach((r) => mk(`${HOME}/projects/${r.name}/README.md`, { repo: r.name }));
  posts().forEach((p) => mk(`${HOME}/blog/${p.slug}.md`, { post: p.slug }));
  mk(HOME + '/pictures/me.jpg', { img: 1 });
  mk(HOME + '/documents/resume.pdf', { pdf: 1 });
  mk(HOME + '/.bash_history', `cd ~/projects/flipguard && make deploy\ngit push origin main\nls -la\nchmod 000 ~/.ghost          # nobody looks in here\nnmap -p- localhost\ncat ~/.ghost/key | base64 -d\nssh ghost@localhost -p 1337\nhistory -c                  # TODO: actually run this`);
  mk(HOME + '/.ghost/README', 'if you are reading this, you got past chmod.\nnice.\n\nthe door is on a port hackers like.\nthe key is in this folder, wearing a disguise.');
  mk(HOME + '/.ghost/key', (blob as any).key);
  mk(HOME + '/.zshrc', `# ~/.zshrc\nexport EDITOR=nvim\nalias ll='ls -la'\nalias cv='resume'\nPROMPT='┌──(%n㉿%m)-[%~]\n└─$ '`);
  mk('/etc/os-release', `NAME="archbox"\nPRETTY_NAME="archbox (Linux From Scratch inside)"\nHOME_URL="${GH}"`);
  mk('/etc/hostname', CONFIG.host); mk('/tmp'); mk('/usr/bin');
  return root;
}
/** the filesystem is rebuilt whenever live data (repos, posts) changes */
const fs = () => { const d = getData(); if (fsFor !== d) { FS = buildFS(); fsFor = d; } return FS; };
export const norm = (p: string | undefined, cwd: string) => {
  if (!p) return cwd;
  if (p === '~' || p.startsWith('~/')) p = HOME + p.slice(1);
  if (!p.startsWith('/')) p = cwd + '/' + p;
  const o: string[] = [];
  p.split('/').forEach((s) => { if (!s || s === '.') return; if (s === '..') o.pop(); else o.push(s); });
  return '/' + o.join('/');
};
export const node = (p: string): FNode | null => {
  let n: FNode = fs();
  for (const s of String(p || '').split('/').filter(Boolean)) { if (n.t !== 'd' || !n.c[s]) return null; n = n.c[s]; }
  return n;
};
export const kids = (n: FNode) => (n.t === 'd' ? Object.keys(n.c).sort((a, b) => +(n.c[b].t === 'd') - +(n.c[a].t === 'd') || a.localeCompare(b)) : []);
export const short = (p: string) => (p === HOME ? '~' : p.startsWith(HOME + '/') ? '~' + p.slice(HOME.length) : p);
export function fileText(n: FNode): string {
  if (n.t !== 'f') return '';
  const v = n.v;
  if (typeof v === 'function') return v();
  if (typeof v === 'string') return v;
  if (v.repo) { const r = repos().find((x) => x.name === v.repo); return r ? `# ${r.name}\n\n${r.desc || 'No description yet.'}\n\nlanguage: ${r.lang || '—'}   stars: ${r.stars}   updated: ${agoShort(r.pushedAt || r.pushed)}\n${r.url}` : ''; }
  if (v.post) { const p = posts().find((x) => x.slug === v.post); return p ? `# ${p.title}\n\n${p.url ? p.url : postBody(p)}` : ''; }
  if (v.img) throw new Error('cat: me.jpg: binary image. view it with: open pictures/me.jpg');
  if (v.pdf) throw new Error('cat: resume.pdf: binary file. try: resume   or: download resume');
  return '';
}
export const walk = (path: string, fn: (p: string, n: FNode) => void) => {
  const n = node(path); if (!n || ghostLocked(path)) return;
  if (n.t === 'f') { fn(path, n); return; }
  kids(n).forEach((k) => walk((path === '/' ? '' : path) + '/' + k, fn));
};
const fileLines = (stdin: string[] | null | undefined, args: string[], sh: Sh, name: string) => {
  if (stdin) return stdin;
  if (!args.length) fail(`${name}: missing file operand`);
  const n = node(norm(args[0], sh.cwd));
  if (!n) fail(`${name}: ${args[0]}: No such file or directory`);
  if (n!.t === 'd') fail(`${name}: ${args[0]}: Is a directory`);
  return fileText(n!).split('\n');
};
const bar = (v: number, n = 8) => { const f = Math.round((v / 3) * n); return S('green', '▰'.repeat(f)) + S('s2 ov', '▱'.repeat(n - f)); };

function evText(e: any): [string, string] | null {
  const full = String((e.repo && e.repo.name) || ''), repo = full.split('/')[1] || full, p = e.payload || {};
  switch (e.type) {
    case 'PushEvent': { const n = p.size || (p.commits || []).length || 1; return [`pushed ${n} commit${n > 1 ? 's' : ''} to`, repo]; }
    case 'CreateEvent': return [p.ref_type === 'repository' ? 'created repository' : `created a ${p.ref_type || 'branch'} in`, repo];
    case 'PullRequestEvent': return [`${p.action || 'opened'} a pull request in`, repo];
    case 'IssuesEvent': return [`${p.action || 'opened'} an issue in`, repo];
    case 'ReleaseEvent': return ['published a release of', repo];
    case 'WatchEvent': return ['starred', full];
    case 'ForkEvent': return ['forked', full];
    case 'PublicEvent': return ['made public', repo];
    default: return null;
  }
}

/* ================= NFT pixels for `nft` (two pixels per character with ▀) ================= */
const NFTPAL = ['#6e8796', '#000000', '#0f0f0f', '#6e1e1e', '#8c6446', '#ae805c'];
const NFTROWS = ['000000000000000000000000', '000000000000000000000000', '000000000000000000000000', '000000002002000000000000', '000000022222202000000000', '000000222222222200000000', '000002222222222220000000', '000022222222222222000000', '000022255555555522000000', '000002255555555552000000', '000002255555555551000000', '000001555555555551000000', '000001511111111111100000', '000001551111511111000000', '000001455115551151000000', '000001455555555551000000', '000001555555551551000000', '000000155555555551000000', '000000155553333551000000', '000000155555555551000000', '000000155555555510000000', '000000015511111100000000', '000000015551000000000000', '000000015551000000000000'];
const NFTSCAN = NFT.scan;

/* ================= manual ================= */
export const MAN: Record<string, [string, string, string[]]> = {
  nft: ['nft', 'my 1-of-1 avatar NFT, stored fully on Base', ['nft']],
  whoami: ['whoami', 'who I am, in two lines', ['whoami']],
  about: ['about', 'a longer introduction', ['about']],
  neofetch: ['neofetch', 'system info, with my ASCII face', ['neofetch']],
  projects: ['projects [filter|stars]', 'every public GitHub repo, newest first. Filter by language or word', ['projects go', 'projects shell', 'projects stars']],
  repo: ['repo <name>', 'details for one repo, with a link', ['repo mev-sim']],
  readme: ['readme <name>', 'fetch a README from GitHub and render it here', ['readme flipguard']],
  commits: ['commits <name>', 'recent commits of a repo, live from GitHub', ['commits mev-forge']],
  activity: ['activity', 'my latest public GitHub activity', ['activity']],
  stats: ['stats', 'languages and numbers across all repos', ['stats']],
  blog: ['blog', 'list posts', ['blog']],
  read: ['read <n|slug>', 'read a post in the terminal', ['read 1']],
  resume: ['resume', 'résumé summary', ['resume']],
  download: ['download resume', 'save the résumé PDF', ['download resume']],
  skills: ['skills', 'skills as services, honest levels', ['skills']],
  experience: ['experience', 'timeline', ['experience']],
  contact: ['contact', 'links', ['contact']],
  ls: ['ls [-la] [dir]', 'list a folder', ['ls projects', 'ls -la']],
  cd: ['cd <dir>', 'change folder', ['cd blog']],
  cat: ['cat <file>', 'print a file. Works in pipes', ['cat about.md', 'cat about.md | grep Linux']],
  tree: ['tree [dir]', 'draw the folder tree', ['tree projects']],
  find: ['find [dir] -name <pattern>', 'find files by name, * works', ['find . -name "*.md"', 'find projects -name "mev*"']],
  grep: ['grep [-i] [-r] <pattern> [file|dir]', 'search text. -r searches every file in a folder', ['grep -r -i linux .', 'projects | grep Go']],
  ascii: ['ascii [play <fx>|show <art>|list]', 'portrait, animations and art', ['ascii', 'ascii play fire', 'ascii show cat']],
  theme: ['theme [name]', 'switch colour theme', ['theme', 'theme gruvbox']],
  cmatrix: ['cmatrix', 'matrix rain. any key stops it', ['cmatrix']],
  site: ['site', 'open the full portfolio site', ['site']],
  reboot: ['reboot', 'replay the boot', ['reboot']],
  man: ['man <command>', 'this manual', ['man grep']],
};

/* ================= commands ================= */
export const CMD: Record<string, Cmd> = {
  help: () => {
    const g: [string, [string, string][]][] = [
      ['start here', [['whoami', 'who I am'], ['about', 'longer intro'], ['neofetch', 'system info']]],
      ['work', [['projects', 'all my GitHub repos'], ['stats', 'numbers + languages'], ['commits <name>', 'commit history'], ['repo <name>', 'details + link'], ['readme <name>', 'read a README here'], ['activity', 'latest on GitHub'], ['skills', 'what I can run'], ['experience', 'timeline'], ['now', 'what I am on right now']]],
      ['writing', [['blog', 'list posts'], ['read <n>', 'read a post here']]],
      ['résumé', [['resume', 'view'], ['download resume', 'save the PDF']]],
      ['contact', [['contact', 'links']]],
      ['files', [['ls', 'list'], ['cd <dir>', 'move'], ['cat <file>', 'print'], ['tree', 'map'], ['find . -name "*.md"', 'find files'], ['grep -r -i linux .', 'search text']]],
      ['fun', [['nft', 'my on-chain avatar'], ['ascii', 'my portrait'], ['ascii list', 'animations + art'], ['cmatrix', 'matrix rain'], ['theme', 'colours']]],
      ['system', [['site', 'open the full site'], ['reboot', 'replay the boot'], ['clear', 'clear screen'], ['history', 'past commands'], ['exit', 'log out']]],
    ];
    return g.map(([t, c]) => `${S('mauve b', t)}\n` + c.map(([k, d]) => `  ${k.includes('<') ? S('blue', pad(k, 18)) : K(k) + ' '.repeat(Math.max(1, 18 - k.length))}${S('sub', d)}`).join('\n')).join('\n\n') +
      `\n\n${S('ov', 'pipes work too:')} ${K('cat about.md | grep Linux')}  ${S('ov', 'manual:')} ${K('man grep')}  ${K('projects | grep Go')}`;
  },
  whoami: () => `${S('pu', CONFIG.user)}\n${S('text', 'DevOps & backend engineer in training · final-year CS @ NSBM (University of Plymouth)')}\n${S('sub', `SE intern @ Raxwo Pvt Ltd · ${CONFIG.location}`)}\n\n${S('ov', 'start here →')} ${K('about')} ${K('projects')} ${K('blog')} ${K('resume')} ${K('contact')}  ${S('ov', 'or')} ${K('help')}`,
  about: () => ({ h: `<div class="tmd">${md(ABOUT_MD)}</div>${S('ov', 'next →')} ${K('projects')} ${K('skills')} ${K('experience')}` }),
  neofetch: () => {
    const ls = langStats(repos()).slice(0, 4).map((x) => x.l).join(' · ');
    const info = [`${S('pu', CONFIG.user)}@${S('ph', CONFIG.host)}`, S('ov', '─'.repeat(15)),
      `${S('mauve', 'OS')}        archbox (LFS 13.1) x86_64`, `${S('mauve', 'Host')}      NSBM · BSc (Hons) CS, final year`, `${S('mauve', 'Kernel')}    7.1.8-lfs`, `${S('mauve', 'Shell')}     zsh`, `${S('mauve', 'Frontend')}  Next.js · React · TypeScript`, `${S('mauve', 'Theme')}     ${esc(PAL[currentTheme()].name)}`,
      `${S('mauve', 'Repos')}     ${repos().length} public · ★ ${stars()}`, `${S('mauve', 'Langs')}     ${esc(ls)}`, `${S('mauve', 'Infra')}     AWS · Terraform · Docker · nginx`, `${S('mauve', 'Work')}      SE intern @ Raxwo Pvt Ltd`, `${S('mauve', 'Locale')}    ${esc(CONFIG.location)}`, '',
      ['mauve', 'blue', 'sapph', 'teal', 'green', 'yellow', 'peach', 'red'].map((c) => `<span style="color:var(--${c})">███</span>`).join('')];
    const n = Math.max(FACE.length, info.length), off = Math.max(0, ((FACE.length - info.length) / 2) | 0), o: string[] = [];
    for (let i = 0; i < n; i++) o.push(faceHtml(i, FACEW) + (info[i - off] || ''));
    return { h: o.join('\n'), cls: 'art' };
  },
  projects: (a) => {
    let L = [...repos()]; const q = a.join(' ').toLowerCase();
    if (q === 'stars') L.sort((x, y) => y.stars - x.stars); else if (q) L = L.filter((r) => (r.name + ' ' + (r.lang || '') + ' ' + r.desc).toLowerCase().includes(q));
    if (!L.length) fail(`projects: nothing matches "${q}"`);
    const w = Math.min(34, Math.max(...L.map((r) => r.name.length)) + 2);
    return `${S('ov', `${L.length} public repos · ${repoSrc()} · click a name to open it on GitHub`)}\n\n` +
      L.map((r) => `${A(r.url, r.name)}${' '.repeat(Math.max(1, w - r.name.length))}<span style="color:${lcol(r.lang)}">${esc(pad(r.lang || '—', 11))}</span>${S('yellow', pad(r.stars ? '★ ' + r.stars : '', 6))}${S('ov', agoShort(r.pushedAt || r.pushed))}`).join('\n') +
      `\n\n${S('ov', 'filter:')} ${K('projects go')} ${K('projects shell')} ${K('projects stars')}  ${S('ov', 'details:')} ${K('repo ' + L[0].name)}`;
  },
  repo: (a) => {
    if (!a[0]) fail('usage: repo <name>   (Tab completes names)');
    const r = findRepo(a[0]); if (!r) fail(`repo: ${a[0]}: not found. try: projects`);
    return `${S('mauve b', r!.name)}\n${esc(r!.desc || 'No description yet.')}\n\n${S('ov', 'language')}  <span style="color:${lcol(r!.lang)}">${esc(r!.lang || '—')}</span>\n${S('ov', 'stars')}     ${r!.stars}\n${S('ov', 'updated')}   ${agoShort(r!.pushedAt || r!.pushed)}\n${S('ov', 'open')}      ${A(r!.url)}\n${S('ov', 'readme')}    ${K('readme ' + r!.name, 'read it here')}`;
  },
  skills: () => TERM_SKILLS.map(([g, it]) => `${S('mauve b', g)}\n` + it.map(([n, v]) => `  ${pad(n, 24)}${bar(v)}`).join('\n')).join('\n\n') + `\n\n${S('ov', '▰ = level out of 3 · honest self-rating')}`,
  experience: () => TIMELINE.map(([w, t, d]) => `${S('ov', pad(w, 16))}${S('mauve', '●')} ${S('text b', t)}\n${' '.repeat(16)}${S('ov', '│')} ${S('sub', d)}`).join('\n'),
  now: () => NOW.map(([t, d]) => `${S('green', '▸')} ${S('text b', t)}\n  ${S('sub', d)}`).join('\n'),
  nft: () => {
    const px: string[] = [];
    for (let y = 0; y < 24; y += 2) { let l = ''; for (let x = 0; x < 24; x++) l += `<span style="color:${NFTPAL[+NFTROWS[y][x]]};background:${NFTPAL[+NFTROWS[y + 1][x]]}">▀</span>`; px.push(l); }
    const info = [S('mauve b', 'onchain-avatar') + S('ov', ' · token #1'), S('ov', '─'.repeat(30)), `${S('blue', 'standard')}  ERC-721 · 1 of 1`, `${S('blue', 'network')}   Base mainnet (8453)`, `${S('blue', 'contract')}  ${A(NFTSCAN, '0xf49c…100B')}`, `${S('blue', 'source')}    ${A(NFTSCAN + '#code', 'verified on Basescan')}`, `${S('blue', 'art')}       24×24 SVG, built by the contract`, `${S('blue', 'storage')}   on-chain · no IPFS, no server`, `${S('blue', 'market')}    ${A(NFT.opensea, 'OpenSea ↗')}`, `${S('blue', 'code')}      ${A(NFT.repo, 'dumidusa/onchain-avatar')}`];
    return `<div style="display:flex;flex-wrap:wrap;gap:1.2em 2.4em;align-items:flex-start;white-space:normal"><div style="line-height:1;font-size:1.25em;white-space:pre">${px.join('\n')}</div><div style="white-space:pre">${info.join('\n')}</div></div>\n${S('ov', '# read the art straight from the chain')}\n${S('mauve', '$')} cast call ${NFT.addr} "svg()(string)" --rpc-url ${NFT.rpc}`;
  },
  contact: () => [`${S('mauve', 'github')}    ${A(GH)}`, CONFIG.email && `${S('mauve', 'email')}     <a href="mailto:${esc(CONFIG.email)}">${esc(CONFIG.email)}</a>`, CONFIG.linkedin && `${S('mauve', 'linkedin')}  ${A(CONFIG.linkedin)}`, `${S('mauve', 'location')}  ${esc(CONFIG.location)} (UTC+05:30)`, `${S('mauve', 'open to')}   DevOps / backend internships · Linux freelance`].filter(Boolean).join('\n'),
  blog: () => {
    const B = posts(); if (!B.length) return S('ov', 'no posts yet. the first one is on its way.');
    return B.map((p, i) => `${S('ov', `[${i + 1}]`)} ${S('text b', p.title)}${p.draft ? ' ' + S('peach', 'draft') : ''}\n    ${S('ov', `${fmtDate(p.date)} · ${p.url ? 'external' : p.mins + ' min read'} · ${p.tags.join(', ')}`)}\n    ${S('sub', p.summary)}\n    ${p.url ? A(p.url, 'open ↗') : K('read ' + (i + 1), 'read here')}`).join('\n\n');
  },
  read: (a) => {
    const q = a[0]; if (!q) fail('usage: read <number or slug>   (see: blog)');
    const B = posts(); const p = B[+q - 1] || B.find((x) => x.slug === q);
    if (!p) fail(`read: ${q}: no such post. try: blog`);
    if (p!.url) return `${S('text b', p!.title)}\nthis post lives outside: ${A(p!.url)}`;
    return { h: `${S('ov', `${fmtDate(p!.date)} · ${p!.mins} min read`)}\n<div class="tmd"><h2>${esc(p!.title)}</h2>${md(postBody(p!))}</div>${S('ov', 'back to')} ${K('blog')}` };
  },
  resume: () => `${S('mauve b', CONFIG.name)} ${S('sub', '· DevOps & backend engineer in training')}\n${S('ov', CONFIG.location + ' · ')}${A(GH, 'github.com/' + CONFIG.handle)}\n\n${S('mauve', 'experience')}  SE intern, Raxwo Pvt Ltd (Oct 2026 – now)\n${S('mauve', 'education')}   BSc (Hons) Computer Science, NSBM · University of Plymouth\n${S('mauve', 'research')}    adaptive zero-downtime deployment (Go, nginx, Prometheus, Raft)\n${S('mauve', 'cert')}        AWS SAA-C03, in progress\n\n${K('download resume', '⤓ download resume.pdf')}  ${K('skills')}  ${K('experience')}`,
  download: (a, sh) => {
    if (!/resume|cv|pdf/.test(a.join(' '))) fail(a.length ? `download: ${a.join(' ')}: only resume.pdf can be downloaded${/jpe?g|png|picture|me/.test(a.join(' ')) ? ' (pictures are view-only)' : ''}` : 'usage: download resume');
    downloadResume().then((ok) => sh.notify('résumé', ok ? 'download started' : 'opened in a new tab'));
    return S('green', `⤓ preparing ${CONFIG.name}-Resume.pdf …`);
  },
  ls: (a, sh) => {
    const long = a.some((x) => /^-\w*l/.test(x)), all = a.some((x) => /^-\w*a/.test(x)), p = a.find((x) => !x.startsWith('-'));
    const n = node(norm(p, sh.cwd)); if (!n) fail(`ls: cannot access '${p}': No such file or directory`);
    if (n!.t === 'f') return esc(p);
    const dir = n as Extract<FNode, { t: 'd' }>;
    const k = kids(dir).filter((x) => all || !x.startsWith('.'));
    const f = (c: string) => {
      const d = dir.c[c].t === 'd', path = short(norm(p ? p + '/' + c : c, sh.cwd)), cmd = d ? `cd ${path} && ls` : `open ${path}`;
      return `<button class="k" style="background:none;padding:0;color:var(--${d ? 'blue' : 'text'})" data-run="${esc(cmd)}">${esc(c)}${d ? '/' : ''}</button>`;
    };
    if (long) return k.map((c) => `${S('ov', lsPerm(norm(p ? p + '/' + c : c, sh.cwd), dir.c[c]))}  ${S('ov', CONFIG.user)}  ${f(c)}`).join('\n');
    return k.map(f).join('  ') || S('ov', '(empty)');
  },
  ll: (a, sh) => CMD.ls(['-la', ...a], sh),
  cd: (a, sh) => {
    const p = norm(a[0] || '~', sh.cwd), n = node(p);
    if (!n) fail(`cd: no such file or directory: ${a[0]}`);
    if (n!.t !== 'd') fail(`cd: not a directory: ${a[0]}`);
    sh.cwd = p; return null;
  },
  pwd: (_a, sh) => esc(sh.cwd),
  cat: (a, sh, stdin) => {
    if (stdin && !a.length) return T(stdin.join('\n'));
    if (!a.length) fail('cat: missing file operand');
    return a.map((x) => { const n = node(norm(x, sh.cwd)); if (!n) fail(`cat: ${x}: No such file or directory`); if (n!.t === 'd') fail(`cat: ${x}: Is a directory`); return T(fileText(n!)); }).join('\n');
  },
  less: (a, sh, i) => CMD.cat(a, sh, i),
  tree: (a, sh) => {
    const root = node(norm(a[0], sh.cwd)); if (!root || root.t !== 'd') fail(`tree: ${a[0] || '.'}: not a directory`);
    let nd = 0, nf = 0;
    const w = (n: any, pre: string): string => kids(n).filter((c) => !c.startsWith('.')).map((c, i, arr) => {
      const lst = i === arr.length - 1, ch = n.c[c]; ch.t === 'd' ? nd++ : nf++;
      return pre + (lst ? '└── ' : '├── ') + (ch.t === 'd' ? S('blue', c + '/') : esc(c)) + (ch.t === 'd' ? '\n' + w(ch, pre + (lst ? '    ' : '│   ')) : '');
    }).filter(Boolean).join('\n').replace(/\n+$/, '');
    const o = w(root, '');
    return `${S('blue', a[0] || '.')}\n${o.replace(/\n\n/g, '\n')}\n\n${nd} directories, ${nf} files`;
  },
  echo: (a) => esc(a.join(' ').replace(/\$USER/g, CONFIG.user).replace(/\$HOME/g, HOME).replace(/\$SHELL/g, '/bin/zsh')),
  clear: (_a, sh) => { sh.clear(); return null; },
  history: () => esc(HIST.map((h, i) => `${String(i + 1).padStart(5)}  ${h}`).join('\n')),
  grep: (a, sh, stdin) => {
    const iF = a.includes('-i') || a.includes('-ri') || a.includes('-ir'), rec = a.includes('-r') || a.includes('-ri') || a.includes('-ir'), r = a.filter((x) => !/^-(i|r|ri|ir)$/.test(x));
    const mark = (l: string, re: RegExp) => { let h = '', k = 0; re.lastIndex = 0; l.replace(re, (m, off) => { h += esc(l.slice(k, off)) + S('red b', m); k = off + m.length; return m; }); return h + esc(l.slice(k)); };
    if (rec && !stdin) {
      if (!r.length) fail('usage: grep -r PATTERN [dir]');
      const re = new RegExp(r[0].replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), iF ? 'gi' : 'g'), root = norm(r[1] || '.', sh.cwd), o: string[] = [];
      walk(root, (p, n) => {
        let t: string; try { t = fileText(n); } catch { return; }
        t.split('\n').forEach((l, i) => { re.lastIndex = 0; if (re.test(l) && o.length < 60) o.push(`${K('open ' + short(p), short(p))}${S('ov', ':' + (i + 1) + ':')} ${mark(l, re)}`); });
      });
      return o.length ? o.join('\n') : S('ov', 'no matches');
    }
    if (!r.length) fail('usage: grep [-i] PATTERN [FILE]');
    const src = stdin || fileLines(null, r.slice(1), sh, 'grep');
    const re = new RegExp(r[0].replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), iF ? 'gi' : 'g');
    return src.filter((l) => { re.lastIndex = 0; return re.test(l); }).map((l) => mark(l, re)).join('\n');
  },
  head: (a, sh, stdin) => { const n = +(a.find((x) => /^-\d+$/.test(x)) || '-10').slice(1); return T(fileLines(stdin, a.filter((x) => !/^-/.test(x)), sh, 'head').slice(0, n).join('\n')); },
  tail: (a, sh, stdin) => { const n = +(a.find((x) => /^-\d+$/.test(x)) || '-10').slice(1); return T(fileLines(stdin, a.filter((x) => !/^-/.test(x)), sh, 'tail').slice(-n).join('\n')); },
  wc: (a, sh, stdin) => {
    const L = fileLines(stdin, a.filter((x) => !x.startsWith('-')), sh, 'wc').filter((l, i, arr) => !(i === arr.length - 1 && l === ''));
    const w = L.join(' ').split(/\s+/).filter(Boolean).length;
    return a.includes('-l') ? String(L.length) : `${String(L.length).padStart(7)}${String(w).padStart(8)}${String(L.join('\n').length).padStart(8)}`;
  },
  sort: (a, sh, stdin) => { const L = [...fileLines(stdin, a.filter((x) => !x.startsWith('-')), sh, 'sort')].sort(); return T((a.includes('-r') ? L.reverse() : L).join('\n')); },
  open: (a, sh) => {
    const q = a[0]; if (!q) fail('usage: open <file or url>');
    if (/^https:\/\//.test(q)) { openUrl(q); return S('ov', 'opening ' + q); }
    const p = norm(q, sh.cwd), n = node(p); if (!n) fail(`open: ${q}: No such file or directory`);
    if (n!.t === 'd') return CMD.ls([q], sh);
    const v = (n as any).v;
    if (v.img) return CMD.ascii([], sh);
    if (v.pdf) return CMD.resume([], sh);
    if (v.repo) { const r = repos().find((x) => x.name === v.repo); if (r) { openUrl(r.url); return S('ov', 'opening ' + r.url); } }
    if (v.post) { const i = posts().findIndex((x) => x.slug === v.post); return CMD.read([String(i + 1)], sh); }
    return CMD.cat([q], sh);
  },
  xdg_open: (a, sh) => CMD.open(a, sh),
  ascii: (a, sh) => {
    if (a[0] === 'play') { const n = a[1]; if (!FX[n]) fail(`ascii play: try one of ${Object.keys(FX).join(', ')}`); sh.printFx({ fx: n }); return S('ov', `playing ${n} · run any command to stop`); }
    if (a[0] === 'show') {
      const g = GALLERY.find((x) => x.id === a[1]); if (!g) fail(`ascii show: try one of ${GALLERY.map((x) => x.id).join(', ')}`);
      if (g!.static) return { h: `<span class="mauve">${esc(g!.art)}</span>`, cls: 'art' };
      sh.printFx({ art: g!.id }); return null;
    }
    if (a[0] === 'list' || a[0] === 'help') return `${S('mauve b', 'animations')}  ${Object.keys(FX).map((k) => K('ascii play ' + k, k)).join(' ')}\n${S('mauve b', 'gallery')}     ${GALLERY.map((g) => K('ascii show ' + g.id, g.id)).join(' ')}\n${S('mauve b', 'portrait')}    ${K('ascii', 'my portrait')}`;
    if (!ME) fail('ascii: portrait still loading, try again');
    const cols = Math.max(30, Math.min(+a[0] || 110, Math.floor((sh.width() - 30) / 7.4)));
    const g = grid(ME!, cols, [0, 0, 1, 0.62]); let o = '';
    for (let y = 0; y < g.rows; y++) { let line = ''; for (let x = 0; x < g.cols; x++) { const p = y * g.cols + x; line += g.ch[p] === ' ' ? ' ' : `<span style="color:${g.col[p]}">${esc(g.ch[p])}</span>`; } o += line.replace(/\s+$/, '') + '\n'; }
    return { h: o + S('ov', '~/pictures/me.jpg · view-only'), cls: 'art' };
  },
  donut: (_a, sh) => { sh.printFx({ fx: 'donut' }); return null; },
  man: (a) => {
    const q = a[0];
    if (!q) return `${S('ov', 'usage: man <command>   · pages:')} ${Object.keys(MAN).map((k) => K('man ' + k, k)).join(' ')}`;
    const m = MAN[q];
    if (!m) { if (repos().some((r) => r.name === q)) return CMD.repo([q], null as any); fail(`No manual entry for ${q}. try: man man`); }
    return `${S('b', (q.toUpperCase() + '(1)').padEnd(30))}${S('ov', 'archbox manual')}\n\n${S('mauve b', 'NAME')}\n       ${esc(q)} - ${esc(m[1])}\n\n${S('mauve b', 'SYNOPSIS')}\n       ${esc(m[0])}\n\n${S('mauve b', 'EXAMPLES')}\n${m[2].map((x) => '       ' + K(x)).join('\n')}`;
  },
  find: (a, sh) => {
    const ni = a.indexOf('-name'), pat = ni >= 0 ? a[ni + 1] : null, dir = a.find((x, i) => !x.startsWith('-') && i !== ni + 1) || '.', root = norm(dir, sh.cwd);
    if (!node(root)) fail(`find: '${dir}': No such file or directory`);
    const re = pat ? new RegExp('^' + pat.replace(/[.+?^${}()|[\]\\]/g, '\\$&').replace(/\*/g, '.*') + '$', 'i') : null;
    const o: string[] = []; walk(root, (p) => { const nm = p.split('/').pop()!; if (!re || re.test(nm)) o.push(short(p)); });
    return o.length ? o.map((p) => K('open ' + p, p)).join('\n') : S('ov', 'no matches');
  },
  commits: (a, sh) => {
    const q = a[0]; if (!q) fail('usage: commits <repo>');
    const r = findRepo(q); if (!r) fail(`commits: ${q}: no such repo`);
    const d = sh.print(S('ov', `fetching commits for ${r!.name} …`));
    loadRepoResource('commits', r!).then((cs) => {
      if (!cs || !cs.length) { d.set(`${S('ov', 'commits load live from GitHub once the site is hosted:')} ${A(r!.url + '/commits')}`); return; }
      const wk = weeklyCommits(cs), mx = Math.max(1, ...wk), B = ' ▁▂▃▄▅▆▇█';
      d.set(`${S('mauve b', r!.name)} ${S('ov', `· ${cs.length}${cs.length >= 100 ? '+' : ''} commits · last 26 weeks`)}\n${S('mauve', wk.map((v) => B[v ? Math.max(1, Math.round((v / mx) * 8)) : 0]).join(''))}\n\n` +
        cs.slice(0, 10).map((c) => `${c.url ? A(c.url, c.sha) : S('blue', c.sha)}  ${S('ov', pad(agoShort(c.date), 15))}${esc(c.msg)}`).join('\n'));
    });
    return null;
  },
  stats: () => {
    const ls = langStats(repos()), w = 30;
    return `${S('mauve b', 'github.com/' + CONFIG.handle)}  ${S('ov', repoSrc())}\n\n${pad('public repos', 16)}${repos().length}\n${pad('stars', 16)}${stars()}\n${pad('languages', 16)}${ls.length}\n${pad('blog posts', 16)}${posts().length}\n\n` +
      ls.map((x) => `${pad(x.l, 12)}<span style="color:${lcol(x.l)}">${'█'.repeat(Math.max(1, Math.round((x.p / 100) * w)))}</span> ${S('ov', Math.round(x.p) + '%')}`).join('\n');
  },
  readme: (a, sh) => {
    const q = a[0]; if (!q) fail('usage: readme <repo>   (Tab completes names)');
    const r = findRepo(q); if (!r) fail(`readme: ${q}: no such repo. try: projects`);
    const d = sh.print(S('ov', `fetching ${r!.name}/README.md from GitHub …`));
    loadRepoResource('readme', r!).then((t) => {
      d.set(t ? `<div class="tmd">${md(t, rawBase(r!), blobBase(r!))}</div>${S('ov', 'open on GitHub →')} ${A(r!.url)}` : `${S('ov', 'the README loads live from GitHub once the site is hosted. open it here:')} ${A(r!.url)}`);
    });
    return null;
  },
  activity: () => {
    const ev = getData().events;
    const rows = ev ? ev.map((e) => [e, evText(e)] as const).filter((x) => x[1]).slice(0, 14).map(([e, x]) => { const [t, r] = x!; return `${S('ov', pad(agoShort(e.created_at), 15))}${esc(t)} ${repos().some((y) => y.name === r) ? K('repo ' + r, r) : S('blue', r)}`; }) : null;
    return rows && rows.length ? `${S('ov', 'latest public activity on GitHub')}\n\n${rows.join('\n')}`
      : `${S('ov', `live activity loads from GitHub once the site is hosted · recent pushes (${repoSrc()}):`)}\n\n` + repos().slice(0, 10).map((r: Repo) => `${S('ov', pad(agoShort(r.pushedAt || r.pushed), 15))}updated ${K('repo ' + r.name, r.name)}`).join('\n');
  },
  reboot: (_a, sh) => { setTimeout(() => sh.reboot(), 400); return S('peach', 'Broadcast message: the system is going down for reboot NOW!'); },
  theme: (a) => {
    if (!a[0]) return `${S('ov', 'current:')} ${esc(PAL[currentTheme()].name)}\n\n` + Object.entries(PAL).map(([k, p]) => `${K('theme ' + k, k)}${' '.repeat(10 - k.length)}${['mauve', 'blue', 'green', 'yellow', 'peach', 'red'].map((c) => `<span style="color:${(p as any)[c]}">██</span>`).join('')}  ${S('sub', p.name)}`).join('\n');
    if (!applyTheme(a[0])) fail(`theme: ${a[0]}: unknown. try: theme`);
    return S('green', `theme → ${PAL[currentTheme()].name}`);
  },
  cmatrix: (_a, sh) => { sh.overlay('matrix'); return null; },
  site: (_a, sh) => { sh.go('site'); return null; },
  gui: (_a, sh) => { sh.go('site'); return null; },
  startx: () => `${S('ov', 'the tiling desktop retired: the full site took its place.')} ${K('site', 'open the site')}`,
  exit: (_a, sh) => { sh.go('start'); return null; },
  logout: (a, sh) => CMD.exit(a, sh),
  date: () => esc(new Date().toString()),
  uname: (a) => (a.includes('-a') ? `Linux ${CONFIG.host} 7.1.8-lfs #1 SMP PREEMPT_DYNAMIC x86_64 GNU/Linux` : 'Linux'),
  uptime: () => ` ${new Date().toTimeString().slice(0, 8)} up 22 years, 1 user, load average: 0.42, 0.31, 0.18`,
  hostname: () => CONFIG.host,
  id: () => `uid=1000(${CONFIG.user}) gid=1000(${CONFIG.user}) groups=1000(${CONFIG.user}),10(wheel),998(docker),27(devops)`,
  sudo: (a, sh) => {
    if (/^rm -rf \/$/.test(a.join(' ').trim())) { sh.overlay('panic'); return S('red', `[sudo] password for ${CONFIG.user}: ********`); }
    return S('red', `${CONFIG.user} is not in the sudoers file. This incident will be reported.`);
  },
  rm: (a) => fail(a.includes('-rf') && a.includes('/') ? "rm: it is dangerous to operate recursively on '/'\nrm: use --no-preserve-root to override this failsafe" : 'rm: read-only file system (this is a portfolio)'),
  cp: (a) => fail(/pictures|\.jpe?g|\.png/.test(a.join(' ')) ? 'cp: pictures/me.jpg: Permission denied (view-only)' : 'cp: read-only file system'),
  mv: (a, sh) => CMD.cp(a, sh),
  scp: () => fail('scp: pictures are view-only and the network is sandboxed'),
  wget: () => fail('wget: network is sandboxed. try: open <https url>'),
  curl: (a, sh) => CMD.wget(a, sh),
  vim: () => fail('vim: no editor here. try: cat <file>   (and yes, :q works in real life too)'),
  nano: (a, sh) => CMD.vim(a, sh),
  nvim: (a, sh) => CMD.vim(a, sh),
};
CMD.education = CMD.experience;
CMD.social = CMD.contact;

/** ghost mode swaps some commands for its own (filled in by ghost.ts) */
export const GCMD: Record<string, Cmd> = {};

/* ================= running a line ================= */
const tok = (s: string) => (s.match(/"[^"]*"|'[^']*'|\S+/g) || []).map((x) => (/^["'].*["']$/.test(x) ? x.slice(1, -1) : x));

/** run one `a | b | c` segment; returns false to stop an `&&` chain */
export function runPipe(sh: Sh, s: string): boolean {
  if (!s) return true;
  const segs = s.split('|').map((x) => x.trim());
  let res: Result = null, stdin: string[] | null = null;
  for (const seg of segs) {
    const [cmd, ...args] = tok(seg); if (!cmd) continue;
    const f = (GHOST.on && GCMD[cmd]) || CMD[cmd];
    if (!f) {
      const best = Object.keys(CMD).map((c) => [c, lev(c, cmd)] as const).sort((a, b) => a[1] - b[1])[0];
      sh.print(`<span class="r">zsh: command not found: ${esc(cmd)}</span>` + (best && best[1] <= 2 ? `\n${S('ov', 'did you mean')} ${K(best[0])}${S('ov', '?')}` : '') + `\n${S('ov', 'see what you can do:')} ${K('help')}`);
      return false;
    }
    try { res = f(args, sh, stdin); } catch (e: any) { sh.print(`<span class="r">${esc(e.message)}</span>`); return false; }
    stdin = res == null ? [] : toText(typeof res === 'object' ? res.h : res).split('\n');
  }
  if (res != null) { if (typeof res === 'object') sh.print(res.h, res.cls); else sh.print(res); }
  return true;
}

/** Tab completion: commands, repo names, themes, man pages, posts, ascii pieces, paths */
export function complete(sh: Sh, value: string): { value: string; list?: string } {
  const parts = value.split(/\s+/), last = parts[parts.length - 1];
  let cands: string[];
  if (parts.length === 1) cands = Object.keys(GHOST.on ? { ...CMD, ...GCMD } : CMD).filter((c) => c.startsWith(last));
  else if (['projects', 'repo', 'readme', 'commits'].includes(parts[0])) cands = repos().map((r) => r.name).filter((n) => n.toLowerCase().startsWith(last.toLowerCase()));
  else if (parts[0] === 'theme') cands = Object.keys(PAL).filter((n) => n.startsWith(last));
  else if (parts[0] === 'man') cands = Object.keys(MAN).filter((n) => n.startsWith(last));
  else if (parts[0] === 'read') cands = posts().map((p) => p.slug).filter((n) => n.startsWith(last));
  else if (parts[0] === 'ascii') cands = (parts.length === 2 ? ['play', 'show', 'list'] : parts[1] === 'play' ? Object.keys(FX) : GALLERY.map((g) => g.id)).filter((n) => n.startsWith(last));
  else {
    const i = last.lastIndexOf('/'), dir = i >= 0 ? last.slice(0, i + 1) : '', base = last.slice(i + 1), n = node(norm(dir || '.', sh.cwd));
    cands = n && n.t === 'd' ? kids(n).filter((k) => k.startsWith(base)).map((k) => dir + k + (n.c[k].t === 'd' ? '/' : '')) : [];
  }
  if (cands.length === 1) { parts[parts.length - 1] = cands[0] + (parts.length === 1 ? ' ' : ''); return { value: parts.join(' ') }; }
  if (cands.length > 1) {
    let p = cands[0]; cands.forEach((c) => { while (!c.startsWith(p)) p = p.slice(0, -1); });
    if (p.length > last.length) { parts[parts.length - 1] = p; return { value: parts.join(' ') }; }
    return { value, list: cands.map((c) => (c.endsWith('/') ? S('blue', c) : esc(c))).join('  ') };
  }
  return { value };
}

export const promptHtml = (cwd: string) =>
  `<span class="pl">┌──(</span><span class="pu">${GHOST.on ? 'ghost' : CONFIG.user}㉿</span><span class="ph">${GHOST.on ? 'underground' : CONFIG.host}</span><span class="pl">)-[</span><span class="pp">${GHOST.on ? '~' : esc(short(cwd))}</span><span class="pl">]</span>`;

export { blob as GHOST_BLOB };
