'use client';
import { useState } from 'react';
import { CONFIG } from '@/lib/config';
import { Eyebrow, Placeholder, W, useClock } from '../ui';
import { useResume } from '../useResume';

const Row = ({ k, children, extra }: { k: string; children: React.ReactNode; extra?: React.ReactNode }) => (
  <li className="grid sm:grid-cols-[9rem_1fr_auto] gap-x-8 gap-y-2 items-center py-6 border-t border-line">
    <span className="text-mute">{k}</span><span className="text-[clamp(20px,2.4vw,26px)] font-medium break-words">{children}</span><span>{extra}</span>
  </li>
);

export default function Contact() {
  const t = useClock(CONFIG.tz);
  const { note, download } = useResume();
  const [copied, setCopied] = useState('Copy');
  const copy = async () => {
    try { await navigator.clipboard.writeText(CONFIG.email!); setCopied('Copied'); } catch { setCopied('Copy failed'); }
  };
  return (
    <section id="contact" className="scroll-mt-16">
      <div className={`${W} py-20 md:py-28`}>
        <Eyebrow id="contact" />
        <h2 className="text-[clamp(40px,6vw,72px)] font-bold tracking-[-0.03em] leading-[1] max-w-[14ch]">Let&apos;s build something reliable.</h2>
        <p className="mt-6 text-[18px] text-mute max-w-[56ch]">{CONFIG.status}. It is <span>{t}</span> in Colombo right now.</p>
        <ul className="mt-12 border-b border-line">
          <Row k="Email" extra={CONFIG.email ? <button className="h-10 px-4 rounded-md border border-line bg-white text-[14px] hover:border-ink" onClick={copy}>{copied}</button> : <Placeholder t="add your email" />}>
            {CONFIG.email ? <a className="hover:text-steel" href={`mailto:${CONFIG.email}`}>{CONFIG.email}</a> : <span className="text-fog">Not set yet</span>}
          </Row>
          <Row k="LinkedIn" extra={CONFIG.linkedin ? null : <Placeholder t="add your LinkedIn link" />}>
            {CONFIG.linkedin ? <a className="hover:text-steel" href={CONFIG.linkedin} target="_blank" rel="noopener">LinkedIn profile</a> : <span className="text-fog">Not set yet</span>}
          </Row>
          <Row k="GitHub"><a className="hover:text-steel" href={CONFIG.github} target="_blank" rel="noopener">github.com/{CONFIG.handle}</a></Row>
          <Row k="Resume"><button className="hover:text-steel text-left" onClick={download}>resume.pdf</button></Row>
        </ul>
        {note && <p className="mt-3 text-[14px] text-mute">{note}</p>}
      </div>
    </section>
  );
}
