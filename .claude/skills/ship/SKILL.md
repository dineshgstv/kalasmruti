---
name: ship
description: Finish a change on kalasmruti — run the full quality gate, verify build and viewports, and commit cleanly.
---

# Ship a change

1. `git status` — verify only intended files are staged; never commit `.env*`.
2. Run the full quality gate:
   `pnpm format:check && pnpm lint && pnpm lint:css && pnpm typecheck && pnpm test && pnpm build`
3. Verify responsive layout at 1440 / 1024 / 768 / 390 / 320 (`pnpm test:e2e` when UI/routes changed) and Core Web Vitals (LCP, CLS = 0, INP).
4. Commit with a clear, concise message describing the reader-facing or architectural change.
