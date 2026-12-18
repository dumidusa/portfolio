'use client';
import { useEffect, useRef, useState, type ReactNode } from 'react';

/** page width wrapper */
export const W = 'max-w-[1200px] mx-auto px-5 md:px-8';
export const B_INK = 'inline-flex items-center justify-center h-12 px-6 rounded-md bg-night text-snow font-medium hover:bg-night2 transition-colors';
export const B_LINE = 'inline-flex items-center justify-center h-12 px-6 rounded-md border border-[#C5CDDA] text-ink font-medium hover:border-ink transition-colors';
export const SHADES = ['#2E3440', '#4C6A92', '#88C0D0', '#A3ADBF', '#D8DEE9', '#5E81AC'];

export const SECTIONS: [string, string][] = [
  ['activity', 'Activity'], ['work', 'Work'], ['nft', 'NFT'], ['projects', 'Projects'], ['experience', 'Experience'],
  ['skills', 'Skills'], ['writing', 'Writing'], ['ascii', 'ASCII'], ['contact', 'Contact'],
];

/** a shell line above each section title: the command that would print it */
export const EYEBROWS: Record<string, string> = {
  work: '$ ls ~/work --pinned',
  nft: '$ cast call 0xf49c…100B "tokenURI(uint256)(string)" 1',
  projects: '$ git log --graph --all · gh repo list dumidusa',
  experience: '$ git log --oneline --career',
  skills: '$ systemctl list-units --type=skill',
  writing: '$ ls ~/blog/*.md',
  ascii: '$ ./ascii --live',
  contact: '$ ssh dumidu@archbox',
};

export function Eyebrow({ id, dark }: { id: string; dark?: boolean }) {
  const t = EYEBROWS[id];
  if (!t) return null;
  return <p className={`font-mono text-[13px] mb-3 ${dark ? 'text-frost' : 'text-steel'}`}>{t}</p>;
}

export const Placeholder = ({ t }: { t?: string }) => (
  <span className="inline-flex items-center rounded border border-dashed border-steel/60 px-2 py-[1px] text-[12px] text-steel">placeholder{t ? ': ' + t : ''}</span>
);

export function SectionTitle({ children, sub, dark }: { children: ReactNode; sub?: ReactNode; dark?: boolean }) {
  return (
    <div className="max-w-[64ch]">
      <h2 className="text-[clamp(32px,4vw,48px)] font-bold tracking-[-0.02em] leading-[1.05]">{children}</h2>
      {sub && <p className={`mt-3 text-[17px] ${dark ? 'text-fog' : 'text-mute'}`}>{sub}</p>}
    </div>
  );
}

/** true once the element has scrolled into view (and stays true) */
export function useInView<T extends Element>(threshold = 0.3) {
  const ref = useRef<T>(null);
  const [seen, setSeen] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el || seen) return;
    if (!('IntersectionObserver' in window)) { setSeen(true); return; }
    const io = new IntersectionObserver((es) => { if (es.some((e) => e.isIntersecting)) { setSeen(true); io.disconnect(); } }, { threshold });
    io.observe(el);
    return () => io.disconnect();
  }, [seen, threshold]);
  return [ref, seen] as const;
}

/** ticking local time in Colombo */
export function useClock(tz: string, withSeconds = false) {
  const fmt = () => new Date().toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit', ...(withSeconds ? { second: '2-digit' } : {}), timeZone: tz });
  const [t, setT] = useState('');
  useEffect(() => {
    setT(fmt());
    const id = setInterval(() => setT(fmt()), withSeconds ? 1000 : 15000);
    return () => clearInterval(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tz, withSeconds]);
  return t;
}

/** html that has already been escaped by md() or our own helpers */
export const Html = ({ html, className, as: Tag = 'div' }: { html: string; className?: string; as?: any }) => (
  <Tag className={className} dangerouslySetInnerHTML={{ __html: html }} />
);

export function LangBar({ map }: { map: Record<string, number> | null | undefined }) {
  if (!map) return null;
  const tot = Object.values(map).reduce((a, b) => a + b, 0);
  if (!tot) return null;
  const ent = Object.entries(map).sort((a, b) => b[1] - a[1]).slice(0, 5);
  return (
    <div className="mt-5">
      <div className="flex h-2 rounded-full overflow-hidden bg-snow2">
        {ent.map(([k, v], i) => <span key={k} style={{ width: `${((v / tot) * 100).toFixed(2)}%`, background: SHADES[i] }} />)}
      </div>
      <ul className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-[13px] text-mute">
        {ent.map(([k, v], i) => (
          <li key={k} className="flex items-center gap-1.5">
            <span className="w-2 h-2 rounded-full" style={{ background: SHADES[i] }} />
            {k} {((v / tot) * 100).toFixed(v / tot < 0.01 ? 1 : 0)}%
          </li>
        ))}
      </ul>
    </div>
  );
}
