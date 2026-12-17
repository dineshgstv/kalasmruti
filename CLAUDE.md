# kalasmruti — CLAUDE.md

Public **Kalasmruti by SSCC** website: Next.js 16 (App Router, Server Components by default, `cacheComponents`),
React 19, TypeScript strict, CSS Modules with custom properties (`src/styles/tokens.css`, no Tailwind),
Poppins & Dosis via `next/font/google`.

Data comes from the headless WordPress REST API (`https://kalasmruti.com/wp-json`) through the server-only client
in `src/lib/wp/`.

## Non-negotiable rules

- **Visual parity with `kalasmruti.com`:** warm cream canvas (`#fff5f0`), crimson/maroon accent (`#b10304` / `#aa0909` / `#dd3333`),
  amber/gold accents (`#d88901`), Poppins body & Dosis display typography, white rounded content cards, warm taupe newsletter band (`#73615e`).
- **PageSpeed 95+ & Core Web Vitals:** Server Components by default, tiny `'use client'` islands, `next/image` WebP/AVIF,
  `priority` only on hero LCP, zero CLS (explicit image/container ratios), zero WordPress plugin CSS/JS bloat.
- **SEO on every public page:** `generateMetadata` (Yoast fields + clean fallbacks), canonical URLs, JSON-LD (`src/lib/seo/`),
  `sitemap.xml`, `robots.txt`.
- **Quality gate:** `pnpm format:check && pnpm lint && pnpm lint:css && pnpm typecheck && pnpm test && pnpm build`

## Skills (`.claude/skills`)

`/coding-standards`, `/add-page`, `/ship`
