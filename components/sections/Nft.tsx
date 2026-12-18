'use client';
import { useCallback, useEffect, useRef, useState } from 'react';
import { prefersReducedMotion } from '@/lib/format';
import { useData } from '@/lib/store';
import { NFT, nftPixels } from '@/lib/data/nft';
import { Eyebrow, W, useInView } from '../ui';

const sh = (a: string) => a.slice(0, 6) + '…' + a.slice(-4);
const Lk = ({ u, children }: { u: string; children: React.ReactNode }) => <a className="text-steel hover:underline" href={u} target="_blank" rel="noopener">{children}</a>;
const Row = ({ k, children }: { k: string; children: React.ReactNode }) => (
  <div className="grid grid-cols-[96px_1fr] md:grid-cols-[120px_1fr] gap-4 py-3 border-b border-line last:border-0">
    <dt className="font-mono text-[13px] text-mute pt-[2px]">{k}</dt><dd className="text-[15px] text-ink min-w-0 break-words">{children}</dd>
  </div>
);

/** my 1-of-1 avatar: pixels are painted one by one, as read from the contract's svg() */
export default function Nft() {
  const { nftSvg, nftLive } = useData();
  const cv = useRef<HTMLCanvasElement>(null);
  const raf = useRef(0);
  const [box, seen] = useInView<HTMLDivElement>(0.35);
  const [stage, setStage] = useState('waiting to draw');

  const draw = useCallback(() => {
    const c = cv.current; if (!c) return;
    const G = nftPixels(nftSvg), x = c.getContext('2d')!, P = 16, N = 576, RM = prefersReducedMotion();
    cancelAnimationFrame(raf.current);
    let i = 0;
    x.fillStyle = '#0b0d11'; x.fillRect(0, 0, 384, 384);
    const step = () => {
      const n = RM ? N : Math.min(N, i + 12);
      for (; i < n; i++) { const col = i % 24, r = (i / 24) | 0; x.fillStyle = G[r][col]; x.fillRect(col * P, r * P, P, P); }
      if (i < N) {
        x.fillStyle = '#88C0D0'; x.fillRect((i % 24) * P, ((i / 24) | 0) * P, P, P);
        setStage(`drawing pixel ${i}/576 from svg()`);
        raf.current = requestAnimationFrame(step);
      } else setStage(`24×24 · ${new Set(G.flat()).size} colours · ${nftLive ? 'read live from Base' : 'saved copy · reads live from Base when hosted'}`);
    };
    step();
  }, [nftSvg, nftLive]);

  useEffect(() => { const x = cv.current?.getContext('2d'); if (x) { x.fillStyle = '#0b0d11'; x.fillRect(0, 0, 384, 384); } }, []);
  useEffect(() => { if (seen) draw(); return () => cancelAnimationFrame(raf.current); }, [seen, draw]);

  return (
    <section id="nft" className="border-t border-line scroll-mt-16">
      <div className={`${W} py-20 md:py-28`}>
        <div className="max-w-[64ch]">
          <Eyebrow id="nft" />
          <h2 className="text-[clamp(32px,4vw,48px)] font-bold tracking-[-0.02em] leading-[1.05]">My avatar lives on-chain</h2>
          <p className="mt-3 text-[17px] text-mute">A 1-of-1 pixel-art NFT on Base. The contract keeps the 24×24 art and builds the image itself when asked, so there is no IPFS and no server that can go down.</p>
        </div>
        <div className="mt-12 grid lg:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)] gap-6 items-start">
          <div ref={box} className="rounded-xl bg-[#0b0d11] border border-night overflow-hidden shadow-[0_30px_60px_-30px_rgba(46,52,64,.55)]">
            <div className="flex items-center gap-2 h-9 px-3 bg-night text-fog font-mono text-[12px]">
              <span className="w-2.5 h-2.5 rounded-full bg-[#BF616A]" /><span className="w-2.5 h-2.5 rounded-full bg-[#EBCB8B]" /><span className="w-2.5 h-2.5 rounded-full bg-[#A3BE8C]" />
              <span className="ml-2 truncate">base:8453 · {sh(NFT.addr)} · svg()</span>
              <span className={`ml-auto ${nftLive ? 'text-[#A3BE8C]' : 'text-fog'}`}>{nftLive ? '● live' : '○ saved'}</span>
            </div>
            <div className="p-6 md:p-10 flex justify-center">
              <canvas ref={cv} width={384} height={384} className="w-full max-w-[360px] aspect-square block rounded-md" style={{ imageRendering: 'pixelated' }} role="img" aria-label="Dumidu's pixel avatar: a punk with dark hair and sunglasses" />
            </div>
            <div className="flex flex-wrap gap-x-4 gap-y-1 px-3 py-2 border-t border-night font-mono text-[12px] text-fog">
              <span>{stage}</span><button className="ml-auto text-frost hover:underline" onClick={draw}>↻ redraw</button>
            </div>
          </div>
          <div className="min-w-0">
            <dl className="rounded-xl border border-line bg-white px-5">
              <Row k="standard">ERC-721 · 1 of 1</Row>
              <Row k="network">Base mainnet (chain 8453)</Row>
              <Row k="contract"><Lk u={NFT.scan}><span className="font-mono text-[14px]">{sh(NFT.addr)}</span></Lk></Row>
              <Row k="source"><Lk u={NFT.scan + '#code'}>verified on Basescan</Lk></Row>
              <Row k="token">#1 · held by <span className="font-mono text-[14px]">{sh(NFT.holder)}</span></Row>
              <Row k="art">24×24 SVG, about 1.2 KB, stored in the contract</Row>
              <Row k="built with">Solidity · Foundry · 6 tests</Row>
            </dl>
            <pre className="mt-4 rounded-xl bg-night text-snow2 font-mono text-[12.5px] leading-[1.75] p-5 overflow-x-auto"><span className="text-frost">mint()</span>{'      → token #1 → wallet\n'}<span className="text-frost">tokenURI(1)</span>{' → data:application/json;base64,…\n              └─ image: data:image/svg+xml;base64,<24×24 svg>\n\n'}<span className="text-fog"># read the art straight from the chain</span>{'\n'}<span className="text-frost">$</span>{` cast call ${sh(NFT.addr)} "svg()(string)" --rpc-url https://mainnet.base.org`}</pre>
            <div className="mt-5 flex flex-wrap gap-3">
              <a className="inline-flex items-center h-12 px-6 rounded-md bg-night text-snow text-[16px] font-medium hover:bg-night2" href={NFT.opensea} target="_blank" rel="noopener">View on OpenSea</a>
              <a className="inline-flex items-center h-12 px-6 rounded-md border border-line bg-white text-[16px] font-medium hover:border-fog" href={NFT.scan} target="_blank" rel="noopener">Contract on Basescan</a>
              <a className="inline-flex items-center h-12 px-6 rounded-md border border-line bg-white text-[16px] font-medium hover:border-fog" href={NFT.repo} target="_blank" rel="noopener">Source code</a>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
