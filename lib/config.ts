/**
 * ─────────────────────────────────────────────────────────────
 *  The only file you need to edit.
 *  Everything else (projects, activity, posts, contributions)
 *  loads from GitHub by itself once the site is hosted.
 * ─────────────────────────────────────────────────────────────
 */
export const CONFIG = {
  name: 'Dumidu',
  /** GitHub user: projects, activity and contributions load from here */
  handle: 'dumidusa',
  /** user and host shown in the terminal prompt: user㉿host */
  user: 'dumidu',
  host: 'archbox',
  role: 'DevOps and backend engineer',
  headline: 'I build deploy tooling and the Linux systems under it.',
  intro:
    'Final-year computer science student and software engineering intern in Sri Lanka. I like zero-downtime deploys, small careful backends, and knowing what every layer of the stack is doing.',
  status: 'Open to DevOps and backend roles and freelance work',
  location: 'Colombo, Sri Lanka',
  tz: 'Asia/Colombo',
  github: 'https://github.com/dumidusa',
  /** PLACEHOLDER: 'you@example.com' (null hides it) */
  email: null as string | null,
  /** PLACEHOLDER: 'https://www.linkedin.com/in/...' (null hides it) */
  linkedin: null as string | null,
  /** file in /public */
  resumeFile: 'resume.pdf',
  /** posts load from posts/*.md in this repo (front matter: title, date, summary, tags, draft, url, cover) */
  blogRepo: 'dumidusa/blog',
  /** repo names you never want listed (your profile README is hidden by default) */
  hide: ['dumidusa'],
  /** add this GitHub topic to a repo to pin it in "Selected work" */
  featuredTopic: 'featured',
};

/** prefix for files in /public when the site is served from a sub-path (GitHub Pages) */
export const BASE = process.env.NEXT_PUBLIC_BASE_PATH || '';
export const asset = (p: string) => `${BASE}/${p.replace(/^\//, '')}`;
