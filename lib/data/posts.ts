export type Post = {
  slug: string;
  title: string;
  date: string;
  mins: number;
  md: string;
  summary: string;
  tags: string[];
  /** sample post written as a placeholder */
  draft?: boolean;
  /** a post can also live outside the site */
  url?: string;
  cover?: string;
  src?: string;
};

/* Sample posts, written by Claude as placeholders. Real posts load from CONFIG.blogRepo. */
export const SAMPLE_POSTS: Post[] = [
  {
    slug: 'bluegreen-no-k8s', title: 'Blue/green deploys without Kubernetes', date: '2026-12-17', mins: 5, draft: true,
    tags: ['devops', 'nginx'], summary: 'Zero-downtime deploys with Docker and nginx, and rolling back on metrics.',
    md: `Small teams often run a few Docker hosts behind nginx. They still want zero-downtime deploys. You do not need Kubernetes for that.

## The idea
Run two copies of the app, **blue** and **green**. Only one gets traffic. Deploy to the idle one, check it, then switch nginx.

\`\`\`
upstream app { server 127.0.0.1:8081; }  # blue
# deploy green on :8082, health-check, then:
upstream app { server 127.0.0.1:8082; }  # green
nginx -s reload
\`\`\`

## Rolling back on metrics
In [flipguard](https://github.com/dumidusa/flipguard) the switch is not the end. It watches error rate and latency for a few minutes. If they get worse, it switches back on its own.

## Where it came from
- [bluegreen-deploy](https://github.com/dumidusa/bluegreen-deploy): the first shell version
- [shipwright](https://github.com/dumidusa/shipwright): a webhook-triggered deployer
- flipguard: the metric-driven rollback`,
  },
  {
    slug: 'lfs-on-ubuntu', title: 'Building Linux From Scratch 13.1 on Ubuntu', date: '2026-12-11', mins: 6, draft: true,
    tags: ['linux', 'lfs'], summary: 'Building a whole Linux system from source, and what I would tell myself on day one.',
    md: `I wanted to know what a Linux system really is, so I built one from source code. This is the short version of the log in [lfs-build-log](https://github.com/dumidusa/lfs-build-log).

## The setup
- Host: Ubuntu 24.04.3
- Book: LFS 13.1, systemd edition
- Toolchain: GCC 16.2.0, Binutils 2.47, Glibc 2.44
- Kernel: Linux 7.1.8

## The part that takes the longest
The temporary toolchain. You build a cross compiler first, then use it to build the real one, so nothing from the host leaks in.

\`\`\`
../configure --prefix=$LFS/tools \\
  --with-sysroot=$LFS --target=$LFS_TGT \\
  --disable-nls --enable-gprofng=no
\`\`\`

## What I would tell myself on day one
- Log every command. You will need it when a build fails three chapters later.
- Check the md5sums before you start, not after.
- Take a snapshot of the partition after the toolchain is done.`,
  },
  {
    slug: 'measuring-mev', title: 'What I learned measuring flash-loan arbitrage', date: '2026-10-07', mins: 4, draft: true,
    tags: ['go', 'research'], summary: 'Replaying mainnet history in Go to see if arbitrage claims hold up.',
    md: `Most arbitrage claims online are not measured. I wanted real numbers, so I wrote [mev-sim](https://github.com/dumidusa/mev-sim), a Go simulator that replays mainnet history.

## Rules I set
- Exact integer math, the same as the contracts.
- Every result checked against an archive node.
- Read-only. Nothing is sent to a chain.

## What surprised me
The gaps are real but they close fast, and most of the profit goes to gas and to bots that are already there. Measuring first saved me from building the wrong thing.`,
  },
];

export function postExcerpt(p: Post) {
  if (p.summary) return p.summary;
  const t = p.md.split('\n').find((l) => l.trim() && !/^(#|```|-|\||>|!)/.test(l)) || '';
  return t.replace(/\[([^\]]+)\]\([^)]+\)/g, '$1').replace(/[*`]/g, '').slice(0, 180);
}
