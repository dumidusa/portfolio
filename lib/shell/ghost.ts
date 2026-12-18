/**
 * The underground: a hidden layer for people who read shells.
 *
 *   ls -la → .bash_history → chmod 700 .ghost → base64 -d key → nmap → ssh -p 1337
 *
 * The content is AES-GCM ciphertext (lib/shell/ghost-blob.json). The password typed at the
 * ssh prompt derives the key with PBKDF2, so reading the page source gives away nothing.
 */
import { CONFIG } from '../config';
import { esc, store } from '../format';
import { CMD, GCMD, GHOST_BLOB, S, K, A, fail, norm, node, fileText, type Sh, type Result } from './commands';
import { GHOST, HOME, ghostLocked, type GhostData } from './ghost-state';
import { paintGhost } from './themes';

const b64d = (s: string) => {
  try { return new TextDecoder().decode(Uint8Array.from(atob(s.replace(/\s+/g, '')), (c) => c.charCodeAt(0))); }
  catch { throw new Error('base64: invalid input'); }
};
const b64e = (s: string) => btoa(String.fromCharCode(...new TextEncoder().encode(s)));
const u8 = (s: string) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0));

/** PBKDF2-SHA256 → AES-256-GCM decrypt. null on a wrong password. */
export async function ghostOpen(pass: string): Promise<GhostData | null> {
  try {
    const B = GHOST_BLOB as { s: string; i: string; c: string; n: number };
    const base = await crypto.subtle.importKey('raw', new TextEncoder().encode(String(pass).trim()), 'PBKDF2', false, ['deriveKey']);
    const key = await crypto.subtle.deriveKey({ name: 'PBKDF2', salt: u8(B.s), iterations: B.n, hash: 'SHA-256' }, base, { name: 'AES-GCM', length: 256 }, false, ['decrypt']);
    const pt = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: u8(B.i) }, key, u8(B.c));
    return JSON.parse(new TextDecoder().decode(pt));
  } catch {
    return null;
  }
}

/* every command that reads a path refuses the locked folder */
['cd', 'ls', 'cat', 'less', 'tree', 'head', 'tail', 'wc', 'open', 'find', 'grep'].forEach((n) => {
  const f = CMD[n];
  CMD[n] = (a, sh, i) => {
    for (const x of a) { if (String(x).startsWith('-')) continue; if (ghostLocked(norm(x, sh.cwd))) fail(`${n}: ${x}: Permission denied`); }
    return f(a, sh, i);
  };
});

Object.assign(CMD, {
  chmod: (a: string[], sh: Sh) => {
    const [mode, p] = a.filter((x) => x !== '-R');
    if (!mode || !p) fail('usage: chmod MODE FILE');
    const path = norm(p, sh.cwd), n = node(path);
    if (!n) fail(`chmod: cannot access '${p}': No such file or directory`);
    if (path !== HOME + '/.ghost') fail(`chmod: changing permissions of '${p}': Read-only file system`);
    let r = false, x = false, perm = '';
    if (/^[0-7]{3,4}$/.test(mode)) {
      const d = +mode[mode.length - 3], g = +mode[mode.length - 2], o = +mode[mode.length - 1];
      const t = (v: number) => (v & 4 ? 'r' : '-') + (v & 2 ? 'w' : '-') + (v & 1 ? 'x' : '-');
      perm = 'd' + t(d) + t(g) + t(o); r = !!(d & 4); x = !!(d & 1);
    } else {
      const m = mode.match(/^([ugoa]*)([+=])([rwx]+)$/);
      if (!m) fail(`chmod: invalid mode: '${mode}'`);
      if (m![1] && !/[ua]/.test(m![1])) return null;
      r = m![3].includes('r'); x = m![3].includes('x');
      perm = 'd' + (r ? 'r' : '-') + (m![3].includes('w') ? 'w' : '-') + (x ? 'x' : '-') + '------';
    }
    GHOST.perm = perm; GHOST.locked = !(r && x);
    return null;
  },
  base64: (a: string[], sh: Sh, stdin?: string[] | null) => {
    const dec = a.some((x) => x === '-d' || x === '--decode'), files = a.filter((x) => !x.startsWith('-'));
    let src: string;
    if (stdin && !files.length) src = stdin.join('\n');
    else {
      if (!files.length) fail('usage: base64 [-d] FILE');
      const path = norm(files[0], sh.cwd);
      if (ghostLocked(path)) fail(`base64: ${files[0]}: Permission denied`);
      const n = node(path);
      if (!n) fail(`base64: ${files[0]}: No such file or directory`);
      if (n!.t === 'd') fail(`base64: ${files[0]}: Is a directory`);
      src = fileText(n!);
    }
    return esc(dec ? b64d(src).replace(/\n$/, '') : b64e(src));
  },
  nmap: (a: string[]) => {
    if (!a.some((x) => /^(localhost|127\.0\.0\.1|archbox|::1)$/.test(x))) return S('ov', 'Note: scanning is limited to this machine. try: nmap localhost');
    return `Starting Nmap 7.95 ( https://nmap.org )\nNmap scan report for localhost (127.0.0.1)\nNot shown: 65532 closed tcp ports (conn-refused)\n${S('ov', 'PORT      STATE   SERVICE')}\n22/tcp    ${S('red', 'closed')}  ssh\n80/tcp    ${S('green', 'open')}    http\n1337/tcp  ${S('green', 'open')}    waste\n\nNmap done: 1 IP address (1 host up) scanned in 0.42 seconds`;
  },
  ss: () => `${S('ov', 'State   Recv-Q Send-Q  Local Address:Port   Process')}\nLISTEN  0      128     0.0.0.0:80           nginx\nLISTEN  0      16      127.0.0.1:1337       sshd: ghost [listener]`,
  netstat: () => CMD.ss([], null as any),
  dmesg: () => `[    0.000000] Linux version 7.1.8-lfs (${CONFIG.user}@${CONFIG.host}) (gcc 15.2.0)\n[    0.004211] Command line: root=/dev/nvme0n1p2 rw quiet\n[    0.812000] systemd[1]: Reached target portfolio.target\n${S('ov', '[    1.337000] ghost: hidden service started, owner asked not to be listed')}`,
  su: (a: string[]) => S('red', 'su: Authentication failure') + (a.includes('ghost') ? '\n' + S('ov', 'ghost does not log in locally.') : ''),
  ps: () => `${S('ov', 'USER       PID %CPU %MEM COMMAND')}\nroot         1  0.0  0.1 /sbin/init\n${CONFIG.user}    420  0.3  1.2 zsh\nwww-data   512  0.0  0.4 nginx: worker process\n${S('ov', 'ghost')}     1337  0.0  0.1 ${S('ov', '/usr/sbin/sshd -D -p 1337 -o ListenAddress=127.0.0.1 -o AllowUsers=ghost')}`,
  ssh: (a: string[], sh: Sh) => {
    let port = 22, target: string | null = null;
    for (let i = 0; i < a.length; i++) { if (a[i] === '-p') port = +a[++i]; else if (/^-p\d+$/.test(a[i])) port = +a[i].slice(2); else if (!a[i].startsWith('-')) target = a[i]; }
    if (!target) fail('usage: ssh [-p port] [user@]hostname');
    const [user, host] = target!.includes('@') ? target!.split('@') : [CONFIG.user, target!];
    if (!/^(localhost|127\.0\.0\.1|archbox|::1)$/.test(host)) fail(`ssh: Could not resolve hostname ${host}: Temporary failure in name resolution`);
    if (port !== 1337) fail(`ssh: connect to host ${host} port ${port}: Connection refused`);
    if (user !== 'ghost') return S('red', `${user}@${host}: Permission denied (publickey).`);
    const login = () => {
      let tries = 0;
      const ask = () => sh.ask(`ghost@${host}'s password: `, true, async (v) => {
        const d = await ghostOpen(v);
        if (d) ghostEnter(sh, d);
        else if (++tries < 3) { sh.print(S('ov', 'Permission denied, please try again.')); ask(); }
        else sh.print(S('red', `ghost@${host}: Permission denied (password).`));
      });
      ask();
    };
    if (!GHOST.known) {
      sh.print(`The authenticity of host '[${esc(host)}]:1337 ([127.0.0.1]:1337)' can't be established.\nED25519 key fingerprint is SHA256:gh0St1337dUm1dUund3rgr0undr00tTr33K3yQ.\nThis key is not known by any other names.`);
      sh.ask('Are you sure you want to continue connecting (yes/no/[fingerprint])? ', false, (v) => {
        if (!/^y(es)?$/i.test(v.trim())) { sh.print('Host key verification failed.'); return; }
        GHOST.known = true; store.set('known_hosts', '1');
        sh.print(S('ov', `Warning: Permanently added '[${esc(host)}]:1337' (ED25519) to the list of known hosts.`));
        login();
      });
    } else login();
    return null;
  },
});

/* ---------------- the ghost session ---------------- */
export const GLOGO = ` ██████╗ ██╗  ██╗ ██████╗ ███████╗████████╗
██╔════╝ ██║  ██║██╔═══██╗██╔════╝╚══██╔══╝
██║  ███╗███████║██║   ██║███████╗   ██║
██║   ██║██╔══██║██║   ██║╚════██║   ██║
╚██████╔╝██║  ██║╚██████╔╝███████║   ██║
 ╚═════╝ ╚═╝  ╚═╝ ╚═════╝ ╚══════╝   ╚═╝`;
const GSEC = ['dossiers', 'ideas', 'research', 'graveyard'] as const;
type Sec = (typeof GSEC)[number];
export const GHINTS = ['try: dossiers', 'try: open frontier', 'try: cat manifesto.txt', 'try: graveyard', 'try: grow', 'try: exit'];
export const GCHIPS = ['ls', 'dossiers', 'ideas', 'research', 'graveyard', 'cat manifesto.txt', 'grow', 'exit'];

const STAT: Record<string, string> = {
  building: S('green', '● building'), planned: S('yellow', '◐ planned'), queued: S('yellow', '◐ queued'), designing: S('yellow', '◐ designing'),
  researching: S('yellow', '◐ researching'), writing: S('yellow', '◐ writing'), someday: S('ov', '○ someday'), 'long game': S('ov', '○ long game'),
  years: S('ov', '○ years'), 'the big one': S('red b', '◆ the big one'), killed: S('red', '✗ killed'), pivoted: S('ov', '↻ pivoted'),
};
const gStat = (s: string) => STAT[s] || S('ov', s);
/** [[text]] in a dossier is shown blacked out */
const gRedact = (t: string) => esc(t).replace(/\[\[(.*?)\]\]/g, (_m, x) => `<span class="red" title="redacted">${x}</span>`);
const D = () => GHOST.data!;
const gFind = (id: string) => { for (const s of GSEC) for (const it of D()[s]) if (it.id === id) return [s, it] as const; return null; };
const gList = (sec: Sec) => {
  const L = D()[sec];
  return `${S('mauve b', sec + '/')}  ${S('ov', `${L.length} file${L.length === 1 ? '' : 's'}`)}\n` +
    L.map((it) => `  ${gStat(it.status)}${' '.repeat(Math.max(1, 16 - it.status.length))}${K('open ' + it.id, it.name)}\n    ${S('sub', it.line)}`).join('\n\n');
};
const gCard = ([sec, it]: NonNullable<ReturnType<typeof gFind>>) => {
  const w = 56, head = `── ${sec.replace(/s$/, '')}: ${it.id} `;
  return `${S('ov', head + '─'.repeat(Math.max(4, w - head.length)))}\n${S('mauve b', it.name)}   ${gStat(it.status)}\n${S('text', it.line)}\n\n` +
    it.rows.map(([k, v]) => `${S('blue', k.padEnd(13))}${gRedact(v)}`).join('\n') + `\n${S('ov', '─'.repeat(w))}`;
};
const isSec = (d: string): d is Sec => (GSEC as readonly string[]).includes(d);

Object.assign(GCMD, {
  help: () => `${S('mauve b', 'underground')}  ${S('ov', '· the part of me that does not fit on a CV')}\n\n` +
    [['ls', 'what is down here'], ['dossiers', 'hidden projects'], ['ideas', 'ventures I am chewing on'], ['research', 'the long game'], ['graveyard', 'ideas I killed'], ['open <name>', 'read one file'], ['cat manifesto.txt', 'why'], ['grow', 'watch it grow again'], ['exit', 'go back up']]
      .map(([k, d]) => `  ${k.includes('<') ? S('blue', k.padEnd(20)) : K(k) + ' '.repeat(Math.max(1, 20 - k.length))}${S('sub', d)}`).join('\n'),
  ls: (a: string[]) => { const d = (a.find((x) => !x.startsWith('-')) || '').replace(/\/$/, ''); if (isSec(d)) return gList(d); return [...GSEC.map((s) => K(s, s + '/')), K('cat manifesto.txt', 'manifesto.txt'), K('grow', 'grow.js')].join('  '); },
  cd: (a: string[]) => { const d = (a[0] || '').replace(/\/$/, ''); if (!d || d === '~' || d === '.' || d === '..') return null; if (isSec(d)) return gList(d); return fail(`cd: ${a[0]}: no such directory`); },
  dossiers: () => gList('dossiers'), ideas: () => gList('ideas'), research: () => gList('research'), graveyard: () => gList('graveyard'),
  open: (a: string[]): Result => {
    const q = (a[0] || '').replace(/^.*\//, '').replace(/\.(md|txt)$/, '');
    if (!q) fail('usage: open <name>');
    if (q === 'manifesto') return GCMD.cat(['manifesto.txt'], null as any);
    const f = gFind(q); if (!f) fail(`open: ${a[0]}: no such file. try: ls`);
    return gCard(f!);
  },
  cat: (a: string[]): Result => {
    const q = (a[0] || '').replace(/^.*\//, '');
    if (/^manifesto(\.txt)?$/.test(q)) return S('text', D().manifesto);
    if (isSec(q.replace(/\/$/, ''))) fail(`cat: ${q}: Is a directory`);
    return GCMD.open(a, null as any);
  },
  less: (a: string[]) => GCMD.cat(a, null as any),
  manifesto: () => GCMD.cat(['manifesto.txt'], null as any),
  grow: (_a: string[], sh: Sh) => { sh.grow(); return null; },
  tree: (a: string[], sh: Sh) => GCMD.grow(a, sh),
  whoami: () => `${S('mauve b', 'ghost')}\n${S('sub', 'the same person, after midnight.')}`,
  id: () => 'uid=1337(ghost) gid=1337(ghost) groups=1337(ghost)',
  pwd: () => '/home/ghost',
  hostname: () => 'underground',
  history: () => S('ov', '(empty. ghosts clear their history.)'),
  sudo: () => S('ov', 'ghost does not need sudo.'),
  decrypt: () => `${S('ov', 'some files stay redacted. ask me in person:')} ${A(CONFIG.github, 'github.com/' + CONFIG.handle)}`,
  exit: (_a: string[], sh: Sh) => { GHOST.on = false; paintGhost(false); sh.refresh(); return `logout\n${S('ov', 'Connection to localhost closed.')}`; },
  logout: (a: string[], sh: Sh) => GCMD.exit(a, sh),
});

async function ghostEnter(sh: Sh, data: GhostData) {
  GHOST.data = data;
  sh.print(S('ov', 'Authenticated to localhost ([127.0.0.1]:1337) using "password".'));
  await new Promise((r) => setTimeout(r, 500));
  sh.grow(() => ghostOn(sh));
}

function ghostOn(sh: Sh) {
  GHOST.on = true;
  paintGhost(true);
  sh.clear();
  sh.refresh();
  const d = D();
  sh.print(`<span class="red b" style="display:block;line-height:1.05;white-space:pre">${esc(GLOGO)}</span>\n\n${S('ov', 'Last login: never · from 127.0.0.1')}\n${S('ov', 'this account is not on the public site.')}\n\n${S('text', d.banner)}\n${S('sub', `down here: ${d.dossiers.length} dossiers · ${d.ideas.length} ideas · ${d.research.length} research · ${d.graveyard.length} in the graveyard`)}\n\n${S('ov', 'start →')} ${K('ls')} ${K('dossiers')} ${K('ideas')} ${K('research')} ${K('graveyard')} ${K('cat manifesto.txt', 'manifesto')} ${S('ov', '·')} ${K('help')}`);
}
