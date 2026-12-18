'use client';
import { CONFIG } from '@/lib/config';
import { fmtDate } from '@/lib/format';
import { useData } from '@/lib/store';
import { md } from '@/lib/markdown';
import { postExcerpt } from '@/lib/data/posts';
import { B_LINE, Eyebrow, Html, Placeholder, W } from '../ui';

export function Writing() {
  const { posts, postSource } = useData();
  const list = posts.slice(0, 3);
  return (
    <section id="writing" className="border-t border-line scroll-mt-16">
      <div className={`${W} py-20 md:py-28 grid lg:grid-cols-[minmax(0,1fr)_minmax(0,2fr)] gap-10 lg:gap-20`}>
        <div>
          <Eyebrow id="writing" />
          <h2 className="text-[clamp(32px,4vw,48px)] font-bold tracking-[-0.02em] leading-[1.05]">Writing</h2>
          <p className="mt-3 text-[17px] text-mute">Notes from what I build and break.</p>
          <p className="mt-3 text-[14px] text-mute">
            {postSource === 'live' ? 'Posts load from my blog repo on GitHub.' : <><Placeholder t="3 sample posts by Claude" /> <span className="block mt-2">Real posts will load from the {CONFIG.blogRepo} repo on GitHub.</span></>}
          </p>
          <a href="#blog" className={`mt-7 ${B_LINE} h-11`}>All posts</a>
        </div>
        <ul>
          {list.map((p) => (
            <li key={p.slug} className="border-t border-line first:border-t-0">
              <a href={`#post-${p.slug}`} className="group grid sm:grid-cols-[8rem_1fr] gap-x-8 gap-y-1 py-7">
                <span className="text-[14px] text-mute pt-1">{fmtDate(p.date)}</span>
                <span>
                  <span className="block text-[22px] font-bold leading-snug group-hover:text-steel">{p.title}</span>
                  <span className="block mt-2 text-[16px] text-mute">{postExcerpt(p)}</span>
                  <span className="block mt-2 text-[14px] text-mute">{p.mins} min read</span>
                </span>
              </a>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

/** #blog: every post, readable on the site */
export function BlogPage() {
  const { posts, postSource } = useData();
  return (
    <div className={`${W} py-16 md:py-24`}>
      <a href="#writing" className="text-[15px] text-steel hover:underline">Back to the site</a>
      <h1 className="mt-6 text-[clamp(40px,6vw,64px)] font-bold tracking-[-0.03em] leading-none">Writing</h1>
      <p className="mt-4 text-[17px] text-mute max-w-[60ch]">
        {postSource === 'live' ? 'Posts load from my blog repo on GitHub.' : <><Placeholder t="sample posts by Claude" /> Real posts will load from the {CONFIG.blogRepo} repo on GitHub.</>}
      </p>
      <ul className="mt-12 border-t border-line">
        {posts.map((p) => (
          <li key={p.slug} className="border-b border-line">
            <a href={`#post-${p.slug}`} className="group grid md:grid-cols-[10rem_1fr] gap-x-10 gap-y-1 py-8">
              <span className="text-[14px] text-mute pt-1">{fmtDate(p.date)}</span>
              <span>
                <span className="block text-[24px] font-bold leading-snug group-hover:text-steel">{p.title}</span>
                <span className="block mt-2 text-[16px] text-mute max-w-[64ch]">{postExcerpt(p)}</span>
                <span className="block mt-2 text-[14px] text-mute">{p.mins} min read</span>
              </span>
            </a>
          </li>
        ))}
      </ul>
    </div>
  );
}

/** #post-<slug>: the reader. Markdown is escaped first, links are https only. */
export function PostPage({ slug }: { slug: string }) {
  const { posts } = useData();
  const p = posts.find((x) => x.slug === slug);
  if (!p) return (
    <div className={`${W} py-24 text-center`}>
      <p className="text-[20px] font-medium">That post is not here.</p>
      <a className="mt-4 inline-block text-steel underline" href="#blog">See all posts</a>
    </div>
  );
  const next = posts[(posts.indexOf(p) + 1) % posts.length];
  return (
    <article className="max-w-[70ch] mx-auto px-5 md:px-8 py-16 md:py-24">
      <a href="#blog" className="text-[15px] text-steel hover:underline">All posts</a>
      <h1 className="mt-6 text-[clamp(34px,4.6vw,52px)] font-bold tracking-[-0.02em] leading-[1.06]">{p.title}</h1>
      <p className="mt-5 flex flex-wrap items-center gap-3 text-[15px] text-mute"><span>{fmtDate(p.date)}, {p.mins} min read</span>{p.draft && <Placeholder t="sample post by Claude" />}</p>
      <Html className="md mt-10 text-[18px] leading-[1.75]" html={md(p.md)} />
      {next && next !== p && (
        <div className="mt-16 pt-8 border-t border-line">
          <p className="text-[14px] text-mute">Next post</p>
          <a href={`#post-${next.slug}`} className="text-[22px] font-bold hover:text-steel">{next.title}</a>
        </div>
      )}
    </article>
  );
}
