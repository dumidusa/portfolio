/**
 * Static export: `npm run build` writes a plain HTML/CSS/JS site to ./out
 * that any static host can serve (GitHub Pages, Netlify, nginx, S3 …).
 *
 * For a GitHub Pages project site (https://<user>.github.io/<repo>/) set
 * NEXT_PUBLIC_BASE_PATH=/<repo> when building. The included workflow does it.
 */
const basePath = process.env.NEXT_PUBLIC_BASE_PATH || '';

/** @type {import('next').NextConfig} */
const nextConfig = {
  output: 'export',
  basePath,
  trailingSlash: true,
  images: { unoptimized: true },
  reactStrictMode: true,
  eslint: { ignoreDuringBuilds: true },
};

export default nextConfig;
