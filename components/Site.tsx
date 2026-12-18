'use client';
import { useEffect, useState } from 'react';
import { CONFIG } from '@/lib/config';
import { useData } from '@/lib/store';
import { nftUri } from '@/lib/data/nft';
import { SNAPSHOT_DATE } from '@/lib/data/repos';
import { SECTIONS, useClock } from './ui';
import Hero from './sections/Hero';
import Contributions from './sections/Contributions';
import Work from './sections/Work';
import Nft from './sections/Nft';
import Projects from './sections/Projects';
import { Experience, Skills } from './sections/Experience';
import { Writing, BlogPage, PostPage } from './sections/Writing';
import AsciiLab from './sections/AsciiLab';
import Contact from './sections/Contact';

function Header({ onSearch }: { onSearch: () => void }) {
  const { nftSvg } = useData();
  const t = useClock(CONFIG.tz);
  const [menu, setMenu] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const [current, setCurrent] = useState('');

  useEffect(() => {
    const f = () => setScrolled(scrollY > 8);
    f(); addEventListener('scroll', f, { passive: true });
    const close = () => setMenu(false);
    addEventListener('hashchange', close);
    return () => { removeEventListener('scroll', f); removeEventListener('hashchange', close); };
  }, []);
  /* scroll spy: underline the section in view */
  useEffect(() => {
    const io = new IntersectionObserver((es) => es.forEach((en) => { if (en.isIntersecting) setCurrent(en.target.id); }), { rootMargin: '-45% 0px -50% 0px' });
    ['home', ...SECTIONS.map((x) => x[0])].forEach((id) => { const s = document.getElementById(id); if (s) io.observe(s); });
    return () => io.disconnect();
  }, []);

  return (
    <header className={`sticky top-0 z-20 bg-snow border-b transition-colors ${scrolled ? 'border-line' : 'border-transparent'}`}>
      <div className="max-w-[1200px] mx-auto px-5 md:px-8 h-16 flex items-center gap-6">
        <a href="#home" className="flex items-center gap-2.5 text-[19px] font-bold tracking-[-0.01em] shrink-0">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={nftUri(nftSvg)} alt="" width={28} height={28} className="w-7 h-7 rounded-md" style={{ imageRendering: 'pixelated' }} />{CONFIG.name}
        </a>
        <nav className="hidden lg:flex items-center gap-1 text-[15px]" aria-label="Sections">
          {SECTIONS.map(([id, l]) => <a key={id} href={`#${id}`} aria-current={current === id ? 'true' : undefined} className="navlink px-3 py-2 rounded-md text-mute hover:text-ink">{l}</a>)}
        </nav>
        <span className="flex-1" />
        <span className="hidden xl:inline font-mono text-[12.5px] text-mute"><span>{t}</span> Colombo</span>
        <button onClick={onSearch} className="hidden sm:flex items-center gap-3 h-10 pl-3 pr-2 rounded-md border border-line bg-white text-mute text-[14px] hover:border-fog" aria-label="Search the site">
          Search<kbd className="whitespace-nowrap font-sans text-[12px] px-1.5 py-0.5 rounded bg-snow2 text-mute">Ctrl K</kbd>
        </button>
        <a href="#cli" className="h-10 px-4 inline-flex items-center rounded-md bg-night text-snow text-[14px] font-medium hover:bg-night2">Terminal</a>
        <button onClick={() => setMenu(!menu)} className="lg:hidden h-10 w-10 inline-flex items-center justify-center rounded-md border border-line bg-white" aria-label="Open menu" aria-expanded={menu} aria-controls="menu">
          <svg width="18" height="18" viewBox="0 0 18 18" aria-hidden="true"><path d="M2 5h14M2 9h14M2 13h14" stroke="#2E3440" strokeWidth="1.6" strokeLinecap="round" /></svg>
        </button>
      </div>
      {menu && (
        <div id="menu" className="lg:hidden border-t border-line bg-snow">
          <nav className="max-w-[1200px] mx-auto px-5 py-3 grid grid-cols-2 gap-1 text-[16px]" aria-label="Sections">
            {SECTIONS.map(([id, l]) => <a key={id} href={`#${id}`} className="px-3 py-3 rounded-md hover:bg-snow2">{l}</a>)}
          </nav>
        </div>
      )}
    </header>
  );
}

function Footer() {
  const { repoSource } = useData();
  return (
    <footer className="border-t border-line">
      <div className="max-w-[1200px] mx-auto px-5 md:px-8 py-8 flex flex-wrap gap-x-8 gap-y-3 text-[14px] text-mute">
        <span>{CONFIG.name}, Colombo</span>
        <span>{repoSource === 'live' ? 'Projects and activity load live from GitHub' : 'Showing a saved copy of GitHub data from ' + SNAPSHOT_DATE}</span>
        <span className="font-mono text-[13px]">Next.js · React · TypeScript · Tailwind · Nord</span>
        <a className="font-mono text-[13px] hover:text-ink" href="#cli">$ open terminal</a>
        <span className="flex-1" />
        <a className="hover:text-ink" href="#start">Pick a session again</a>
      </div>
    </footer>
  );
}

export type SiteView = { kind: 'home' } | { kind: 'blog' } | { kind: 'post'; slug: string };

/** the normal portfolio: one page of sections, plus the blog pages */
export default function Site({ view, onSearch, openProject }: { view: SiteView; onSearch: () => void; openProject: (n: string) => void }) {
  return (
    <section id="gui" className="min-h-full flex flex-col" aria-label="Portfolio">
      <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-50 bg-white px-3 py-2 rounded">Skip to content</a>
      <Header onSearch={onSearch} />
      <main id="main" className="flex-1 w-full">
        {view.kind === 'home' && (
          <>
            <Hero openProject={openProject} />
            <Contributions />
            <Work openProject={openProject} />
            <Nft />
            <Projects openProject={openProject} />
            <Experience openProject={openProject} />
            <Skills />
            <Writing />
            <AsciiLab />
            <Contact />
          </>
        )}
        {view.kind === 'blog' && <BlogPage />}
        {view.kind === 'post' && <PostPage slug={view.slug} />}
      </main>
      <Footer />
    </section>
  );
}
