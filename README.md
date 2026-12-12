# Jake Callcut — Personal Portfolio

Live: https://jakecallcut.dev

![Frontend](https://img.shields.io/badge/frontend-React%2BTypeScript-blue)
![Styling](https://img.shields.io/badge/styling-Tailwind%20CSS%20v4-38bdf8)
![Deployment](https://img.shields.io/badge/deploy-GitHub%20Pages-blueviolet)
![Tests](https://img.shields.io/badge/tests-vitest-yellow)

A one-page, editorial portfolio built with React, TypeScript, Vite and Tailwind CSS. Paper and navy palette, Gloock headlines, and an interactive halftone gallery of classical statues: the dots part around the cursor, and clicking the statue morphs it into another.

![Desktop screenshot](scs/desktop_sc.png)

## Getting started

```bash
npm ci          # install dependencies
npm run dev     # start the dev server at http://localhost:5173
npm test        # run the test suite (Vitest + Testing Library)
npm run lint    # lint with ESLint
npm run build   # type-check and build to dist/
npm run preview # serve the production build locally
```

## Editing content

- **Profile content**: hero text, the "Now" line, social links, experience, education, skills, projects and contact details all live in [`src/data/content.json`](src/data/content.json). Projects with `"featured": true` get a large card; the rest appear in the archive list.
- **Writing**: each post is a markdown file in [`src/content/writing/`](src/content/writing) with `title`, `date` and `description` frontmatter. Add new posts to [`public/sitemap.xml`](public/sitemap.xml) as well.
- **CV**: the download links point at `public/Jake_Callcut.pdf` (set in [`src/lib/sections.ts`](src/lib/sections.ts)).
- **Agent-readable copies**: `npm run build` runs [`scripts/generate-agent-files.mjs`](scripts/generate-agent-files.mjs), which writes `index.md`, `llms.txt`, `llms-full.txt`, `profile.json`, `posts/<slug>.md`, the Agent Skills index and the ARD catalog (`/.well-known/ai-catalog.json`) into `dist/` from the same content, so they need no separate editing. The page also registers WebMCP tools ([`WebMcpTools`](src/components/WebMcpTools.tsx)) for agents running in the browser, and `public/robots.txt` declares the site's Content Signals.
- **Link preview**: `public/og-image.png` is the 1200×630 card shown when the site is shared.
- **Images**: logos, project images and pictures in posts live in `public/` at full size, under the URLs that `content.json` and the posts use. When the site builds, [`src/lib/pictures.ts`](src/lib/pictures.ts) has each one resized and saved as AVIF and WebP, and the pages show those. A new logo or project image in `public/` is picked up automatically, as is a new picture in `public/images/`.

## Design system

- **Colour**: theme tokens are CSS variables at the top of [`src/styles/globals.css`](src/styles/globals.css), defined once for light (`:root`) and once for dark (`.dark`). `--statue` tints the halftone artwork and `--tint` sets the navy duotone on project images. Tailwind v4 is configured in that same file (no `tailwind.config`).
- **Type**: Gloock for display headings, Geist for body text and Geist Mono for small labels, all self-hosted via Fontsource. The hero name is fitted to its column with container query units (`.fit-name`).
- **Theme**: light or dark follows the visitor's system setting until they use the toggle, which is remembered. An inline script in `index.html` applies it before first paint.
- **Motion**: sections fade up as they scroll into view, and everything respects `prefers-reduced-motion`.

## Halftone artwork

[`HalftoneArt`](src/components/HalftoneArt.tsx) renders a halftone SVG as particles on a canvas: dots drift away from the cursor and spring back, a click or tap sends a small ripple through them, and the artwork sweeps in from the bottom the first time it scrolls into view. When the artwork changes (or the theme switches), the dots morph into the new piece: both dot sets are ordered along a Hilbert curve and paired off, surplus dots fade out and missing ones split off, and the move sweeps upward from the base. With reduced motion it swaps without animating, and without canvas support it falls back to the plain SVG.

The hero opens on the Winged Victory and cycles through the statues in `STATUES` (in [`src/lib/artworks.ts`](src/lib/artworks.ts)): clicking the statue, or pressing Enter on it, morphs to a different one at random and updates the caption.

To add a piece:

1. Put light and dark versions in `public/images/`. Each SVG should be a few `<path>`s (one per `fill-opacity`) made of square (`M x y h s v s h-s z`) or round (`M x y a r r 0 1 0 2r 0 …`) dots.
2. Add an entry to [`src/lib/artworks.ts`](src/lib/artworks.ts) with both sources, alt text and its caption (`title` is set in italics, followed by `details`). Add it to `STATUES` to include it in the hero gallery.
3. Render it inside a sized box: `<HalftoneArt art={MY_ART} align="left" className="absolute inset-0 size-full" />`. `align` picks the bottom corner it anchors to.

The astrolabe of ʿUmar ibn Yusuf is already defined there, ready to use.

## Structure

```text
src/
  App.tsx               routes, header, footer, scroll handling
  components/
    sections/           Hero, Work, Experience, About, Writing, Contact
    HalftoneArt.tsx     interactive halftone canvas
    Header.tsx          nav with active-section highlighting and mobile menu
    ...
  content/writing/      markdown posts
  data/content.json     site content
  lib/                  theme, SEO, writing loader, artworks, section list
  routes/               Home, Writing, WritingPost, NotFound
  styles/globals.css    tokens, Tailwind setup, component styles
  tests/                smoke tests
public/                 images, CV, favicons, sitemap
```

## Routing

The home page holds every section, reached by anchor links (`/#work`, `/#experience`, `/#about`, `/#writing`, `/#contact`). Writing has its own pages at `/writing` and `/writing/:slug`, and the old `/projects`, `/experience`, `/about` and `/contact` URLs redirect to their sections. Unknown paths show an in-app 404.

Cloudflare serves `index.html` for any path that isn't a file, so deep links work without redirects.

## Deployment

Pushing to `main` builds the site and deploys it to Cloudflare Workers at [jakecallcut.dev](https://jakecallcut.dev). The domains and asset settings are in [`wrangler.jsonc`](wrangler.jsonc).

## Mobile

<img src="scs/mobile_sc.png" alt="Mobile screenshot" width="320" />
