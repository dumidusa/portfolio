/** My 1-of-1 avatar NFT on Base. The contract stores the 24×24 art and builds the SVG itself. */
export const NFT = {
  addr: '0xf49c52147F69912d7e8c6fb469fA28BB64c9100B',
  holder: '0x2FE5B386e7c799d6ACd7bC47568277fcF4D0624F',
  opensea: 'https://opensea.io/assets/base/0xf49c52147F69912d7e8c6fb469fA28BB64c9100B/1',
  scan: 'https://basescan.org/address/0xf49c52147F69912d7e8c6fb469fA28BB64c9100B',
  repo: 'https://github.com/dumidusa/onchain-avatar',
  rpc: 'https://mainnet.base.org',
  /** keccak256("svg()")[:4] */
  svgSelector: '0xbd85f55f',
};

/** Saved copy of the art, same as public/nft.svg. Replaced by the on-chain copy when it loads. */
export const NFT_SVG = `<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' shape-rendering='crispEdges'><rect width='24' height='24' fill='#6e8796'/><path fill='#0f0f0f' d='M8 3h1v1h-1zM11 3h1v1h-1zM7 4h6v1h-6zM14 4h1v1h-1zM6 5h10v1h-10zM5 6h12v1h-12zM4 7h14v1h-14zM4 8h3v1h-3zM16 8h2v1h-2zM5 9h2v1h-2zM17 9h1v1h-1zM5 10h2v1h-2z'/><path fill='#ae805c' d='M7 8h9v1h-9zM7 9h10v1h-10zM7 10h10v1h-10zM6 11h11v1h-11zM6 12h1v1h-1zM6 13h2v1h-2zM12 13h1v1h-1zM7 14h2v1h-2zM11 14h3v1h-3zM16 14h1v1h-1zM7 15h10v1h-10zM6 16h8v1h-8zM15 16h2v1h-2zM7 17h10v1h-10zM7 18h4v1h-4zM15 18h2v1h-2zM7 19h10v1h-10zM7 20h9v1h-9zM8 21h2v1h-2zM8 22h3v1h-3zM8 23h3v1h-3z'/><path fill='#000000' d='M17 10h1v1h-1zM5 11h1v1h-1zM17 11h1v1h-1zM5 12h1v1h-1zM7 12h12v1h-12zM5 13h1v1h-1zM8 13h4v1h-4zM13 13h5v1h-5zM5 14h1v1h-1zM9 14h2v1h-2zM14 14h2v1h-2zM17 14h1v1h-1zM5 15h1v1h-1zM17 15h1v1h-1zM5 16h1v1h-1zM14 16h1v1h-1zM17 16h1v1h-1zM6 17h1v1h-1zM17 17h1v1h-1zM6 18h1v1h-1zM17 18h1v1h-1zM6 19h1v1h-1zM17 19h1v1h-1zM6 20h1v1h-1zM16 20h1v1h-1zM7 21h1v1h-1zM10 21h6v1h-6zM7 22h1v1h-1zM11 22h1v1h-1zM7 23h1v1h-1zM11 23h1v1h-1z'/><path fill='#8c6446' d='M6 14h1v1h-1zM6 15h1v1h-1z'/><path fill='#6e1e1e' d='M11 18h4v1h-4z'/></svg>`;

/** Parse the contract's SVG (rows of `M x y h w` runs) into a 24×24 colour grid. */
export function nftPixels(svg: string): string[][] {
  const G: (string | null)[][] = [...Array(24)].map(() => Array(24).fill(null));
  const bg = (svg.match(/<rect[^>]*fill=['"](#[0-9a-fA-F]{3,8})['"]/) || [])[1] || '#6e8796';
  for (const m of svg.matchAll(/<path fill=['"](#[0-9a-fA-F]{3,8})['"] d=['"]([^'"]+)['"]/g))
    for (const q of m[2].matchAll(/M(\d+) (\d+)h(\d+)/g)) {
      const x = +q[1], y = +q[2], w = +q[3];
      if (y < 24) for (let i = 0; i < w && x + i < 24; i++) G[y][x + i] = m[1];
    }
  return G.map((r) => r.map((c) => c || bg));
}

export const nftUri = (svg: string) => {
  try { return 'data:image/svg+xml;base64,' + btoa(svg); } catch { return ''; }
};

/** Read the art straight from the chain: eth_call svg() and decode the ABI string. */
export async function readNftFromChain(): Promise<string | null> {
  try {
    const r = await fetch(NFT.rpc, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ jsonrpc: '2.0', id: 1, method: 'eth_call', params: [{ to: NFT.addr, data: NFT.svgSelector }, 'latest'] }),
    });
    const j = await r.json();
    const h = String((j && j.result) || '').replace(/^0x/, '');
    if (h.length < 192) return null;
    const len = parseInt(h.slice(64, 128), 16);
    if (!len || len > 20000) return null;
    const bytes = new Uint8Array((h.slice(128, 128 + len * 2).match(/../g) || []).map((x) => parseInt(x, 16)));
    const svg = new TextDecoder().decode(bytes);
    return /^<svg[\s>]/.test(svg) ? svg : null;
  } catch {
    return null;
  }
}
