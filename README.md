# dumidu@archbox

**Live site: [dumidusa.vercel.app](https://dumidusa.vercel.app)**

My portfolio, built with Next.js. When it opens, you pick one of two sides:

- **Enter the shell**: a zsh-style terminal. It has pipes, `&&`, Tab completion, history and man pages, and it shows live GitHub data. Something is hidden in it too.
- **Open the site**: the normal portfolio. It has:
  - an ASCII portrait that turns into my photo
  - my full-year contribution graph
  - my on-chain NFT avatar on Base
  - every repo shown as a git graph
  - the blog, an ASCII lab and contact details

Built with Next.js 15 (App Router), React 19, TypeScript and Tailwind. It exports as **static files**, so it runs on any static host without a server.

## Run it

```bash
npm install
npm run dev        # http://localhost:3000
npm run build      # writes the static site to ./out
npm start          # serves ./out
```

## Edit your details

`lib/config.ts` is the only file you have to edit. It holds your name, role, GitHub handle, status and time zone.

- **Email and LinkedIn are `null` (placeholders).** Fill them in and the contact section shows them.
- **Projects, activity, contributions and posts load live from GitHub** once the site is hosted. Until then, it shows the saved copies in `lib/data/`.
- **Posts** load from `posts/*.md` in the `blogRepo` repo. Front matter: `title`, `date`, `summary`, `tags`, `draft`, `url`, `cover`.
- **Pin a repo** in "Selected work" by adding the GitHub topic `featured`.
- **Images** are in `public/images/` and the résumé is `public/resume.pdf`.

## The hidden layer

The ghost content is encrypted (PBKDF2-SHA256, then AES-256-GCM). The page source only ever holds ciphertext. The browser decrypts it with the password from the terminal puzzle.

```
ghost/ghost.source.json   readable source + passphrase   (git-ignored, keep it local)
        │  npm run ghost:encrypt
        ▼
lib/shell/ghost-blob.json  ciphertext                     (safe to commit)
```

To change the hidden content, edit `ghost/ghost.source.json` and run `npm run ghost:encrypt`, then rebuild. **Never commit `ghost.source.json`.** It contains the password and the plain text.

## Deploy

- **GitHub Pages:** push to `main` and `.github/workflows/deploy.yml` builds and publishes the site. Turn it on once under Settings → Pages → Source: GitHub Actions. If the repo is `<user>.github.io`, set `NEXT_PUBLIC_BASE_PATH` to an empty string in the workflow.
- **Vercel / Netlify:** import the repo. Build command `npm run build`, output folder `out`.
- **Docker:** `docker build -t portfolio . && docker run -p 8080:80 portfolio` (nginx serves `out/`).

## Layout

```
app/                 layout, page, global CSS, self-hosted fonts
components/
  App.tsx            hash router: #start · #cli · #<section> · #project-<repo> · #blog · #post-<slug>
  StartScreen.tsx    the split start screen
  Site.tsx           header, sections, footer
  sections/          Hero, Contributions, Work, Nft, Projects, Experience/Skills, Writing, AsciiLab, Contact
  Overlays.tsx       project drawer, Ctrl K command palette
  terminal/          Terminal, the grow.js reveal, cmatrix / kernel panic
lib/
  config.ts          ← edit me
  store.ts           live data store (saved copy first, then upgraded with live data)
  github.ts          GitHub REST, cached 30 min in localStorage
  shell/             commands, themes, ghost layer, tree engine
  ascii/             mosaic renderer, hero render, text animations
  data/              saved copies: repos, contributions, posts, profile, NFT
```
