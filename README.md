# Kalasmruti by SSCC (Next.js 16 + Headless WordPress)

High-performance, SEO-first Next.js 16 frontend for [Kalasmruti by SSCC](https://kalasmruti.com/), consuming data from the WordPress REST API (`https://kalasmruti.com/wp-json`) without WordPress theme/plugin CSS & JS bloat.

## Stack

| Concern     | Choice                                                         |
| ----------- | -------------------------------------------------------------- |
| Framework   | Next.js 16.3 (App Router, `cacheComponents`), React 19.3       |
| Language    | TypeScript 6.0 (`strict`, `noUncheckedIndexedAccess`)          |
| Styling     | CSS Modules + Design Tokens (`src/styles/tokens.css`)          |
| Fonts       | `next/font/google`: Poppins (400/500/600/700), Dosis (600/700) |
| CMS Backend | Headless WordPress REST API (`/wp/v2`, `/yoast/v1`, `/aigpl`)  |
| Quality     | ESLint 9 flat, Stylelint, Prettier, TypeScript strict          |
| Tests       | Vitest + Testing Library (unit), Playwright (5 viewports E2E)  |

## Local Development

```sh
cp .env.example .env.local
pnpm install
pnpm dev          # http://localhost:3000
```

## Quality Gate

```sh
pnpm format:check && pnpm lint && pnpm lint:css && pnpm typecheck && pnpm test && pnpm build
```
