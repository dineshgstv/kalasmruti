---
name: add-page
description: Add a public page/route to kalasmruti following the visual design, WordPress API contract, PageSpeed 95+, SEO, and accessibility rules.
---

# Add a page

1. Identify the matching WordPress page/custom-post endpoint in `src/lib/wp/` (e.g. `/wp/v2/pages?slug=...`, `/wp/v2/reels`, `/wp/v2/posts`).
2. Add typed data loader & mapper in `src/lib/wp/` with `'use cache'`, `cacheLife`, and `cacheTag`.
3. Create the route under `src/app/<slug>/page.tsx` as a Server Component, plus `loading.tsx` and `error.tsx`.
4. Add `generateMetadata` (canonical, Open Graph, Twitter, Yoast fallback) and JSON-LD (`BreadcrumbList`, `WebPage`/`VideoObject`) via `src/lib/seo/`.
5. Build the UI from `src/components/` and `src/features/` using CSS Modules + `tokens.css` variables only (no raw hex in `*.module.css`).
6. Ensure `priority` only on the hero image, explicit dimensions on all media (CLS = 0), and interactive parts isolated in small `'use client'` islands.
7. Add Vitest unit tests and Playwright E2E coverage across 1440 / 1024 / 768 / 390 / 320, then run `/ship`.
