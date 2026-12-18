import type { Metadata, Viewport } from 'next';
import localFont from 'next/font/local';
import { CONFIG } from '@/lib/config';
import './globals.css';

/* self-hosted fonts: no request to Google at runtime */
const display = localFont({ src: './fonts/red-hat-display.woff2', variable: '--font-display', weight: '400 700', display: 'swap' });
const mono = localFont({ src: './fonts/red-hat-mono.woff2', variable: '--font-mono', weight: '400 700', display: 'swap' });
const jet = localFont({ src: './fonts/jetbrains-mono.woff2', variable: '--font-jet', weight: '400 700', display: 'swap' });
const geist = localFont({ src: './fonts/geist.woff2', variable: '--font-geist', weight: '400 700', display: 'swap' });

export const metadata: Metadata = {
  title: `${CONFIG.name}, ${CONFIG.role}`,
  description: `${CONFIG.name}'s portfolio: DevOps and backend engineering. A Linux shell or the full site, live GitHub projects, an on-chain avatar and ASCII art.`,
  icons: { icon: { url: (process.env.NEXT_PUBLIC_BASE_PATH || '') + '/nft.svg', type: 'image/svg+xml' } },
};
export const viewport: Viewport = { width: 'device-width', initialScale: 1, themeColor: '#ECEFF4' };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${display.variable} ${mono.variable} ${jet.variable} ${geist.variable}`}>
      <body>
        <div hidden dangerouslySetInnerHTML={{ __html: '<!-- not everything here is in the menu. the shell remembers what was typed. -->' }} />
        {children}
      </body>
    </html>
  );
}
