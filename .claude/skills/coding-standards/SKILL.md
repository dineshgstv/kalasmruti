---
name: coding-standards
description: Coding standards for kalasmruti (Next.js 16 / React 19 / TypeScript + Headless WordPress REST API) — folder structure, Server Components, design tokens, Core Web Vitals (PageSpeed 95+), SEO, accessibility, tests. Load before writing or reviewing any code.
---

# Coding standards — kalasmruti

Match the surrounding code; copy the nearest example.

## 1. Folder structure

```
src/app/                 routes only: page.tsx, layout.tsx, loading.tsx, error.tsx, route.ts (BFF under app/api)
src/components/<group>/  reusable UI: ui/ layout/ media/ shared/ — one component per file,
                         PascalCase file = component name, CSS Module beside it (Card.tsx + Card.module.css)
src/features/<feature>/  page-level composition and WordPress data mapping per domain
src/lib/                 framework-free code: wp/ (client.ts server-only, types.ts, mapper.ts),
                         html/ (sanitize & WP HTML parser), seo/ (metadata, jsonld), revalidate/
src/config/              site.ts, breakpoints.ts
src/styles/              tokens.css, globals.css
tests/unit/*.test.ts(x)  Vitest + Testing Library   tests/e2e/*.spec.ts  Playwright
```

A route file composes features and components; it holds no raw HTML parsing or direct fetch calls.

## 2. TypeScript and style

- `strict` + `noUncheckedIndexedAccess`; no `any`; `import type` for types; named exports (no default exports
  except Next route files); props as `export interface XProps`.
- Prettier: single quotes, semicolons, trailing commas, width 100. Run `pnpm lint && pnpm format:check` before every push.
- Pure helpers in `src/lib`; no side effects at module top level.

## 3. Server vs client & PageSpeed 95+

- Server Components by default. `'use client'` only for real interaction (sliders, mobile drawer, lightbox,
  forms, video reels), kept as small leaf islands.
- Data loading in Server Components through `src/lib/wp/` (`import 'server-only'`). Browser-side form/like
  interactions go through BFF routes under `src/app/api/*`.
- Use `'use cache'` + `cacheLife(...)` + `cacheTag(...)` deliberately on every WordPress read; never fetch WP
  data directly from the browser.
- Protect Core Web Vitals:
  - **LCP < 2.5s**: set `priority` on the above-the-fold hero image only, use `next/image` with accurate `sizes`,
    and load fonts via `next/font/google` (`Poppins`, `Dosis`) with `display: 'swap'`.
  - **CLS = 0**: reserve explicit `width`/`height` or `aspect-ratio` on every image, carousel, iframe, and form box.
  - **INP < 200ms**: zero bloated WordPress theme/plugin CSS or jQuery; load heavy embeds (Google Maps) lazily.

## 4. Styling

- CSS Modules only; colours, spacing, type scale, radii from `src/styles/tokens.css` (`var(--color-brand)`);
  Stylelint rejects raw hex/named colours in `*.module.css`.
- Verify every page at 1440 / 1024 / 768 / 390 / 320 viewports.
- Reduced motion respected (`prefers-reduced-motion`); `focus-visible` styles never removed.

## 5. SEO and accessibility

- `generateMetadata` with title, description, canonical, Open Graph/Twitter using Yoast data from WordPress
  with clean fallbacks; JSON-LD (`Organization`, `WebSite`, `WebPage`, `BreadcrumbList`, `VideoObject`) via `src/lib/seo/`.
- Semantic landmarks (`header/nav/main/footer`), one `h1` per page, correct heading hierarchy, descriptive `alt` text,
  keyboard-operable menus/lightbox, accessible labels.

## 6. Tests

- Vitest for WordPress mapping, HTML sanitization, SEO builders, and component tests (`tests/unit`).
- Playwright for routes, responsiveness across 5 viewports, and zero-CLS / accessibility checks (`tests/e2e`).
