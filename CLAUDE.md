# DocVault — Claude Code Context

## What this project is
A personal, single-user document management app. No backend, no auth, no
deployment. Runs on localhost:3000 only.

## Stack
- Next.js (App Router)
- TypeScript
- Tailwind CSS

## Persistence
Documents are stored in IndexedDB via the `idb` npm package.
See REFLECTION.md for the full reasoning behind this choice.
Never use localStorage, sessionStorage, or any server-side storage.

## Document shape
Defined in `types/document.ts`:
- id: string (crypto.randomUUID())
- title: string
- body: string (markdown)
- createdAt: number (Date.now())
- updatedAt: number (Date.now())

## Key rules
- All IndexedDB access must happen in Client Components ("use client"),
  inside useEffect or event handlers — never during SSR or at module top level.
- Auto-save is debounced at 300ms. No manual save button anywhere.
- Pressing Enter in the title field moves focus to the body.
- Markdown rendered with the `marked` package.

## File structure
- lib/db.ts — all IndexedDB functions
- types/document.ts — the Document interface
- app/page.tsx — home page at /
- app/docs/page.tsx — workspace at /docs
- app/docs/[id]/page.tsx — document editor

## Git workflow
- Never commit directly to main.
- Each feature step goes on its own branch, opened as a pull request and
  merged when the step is complete.
- Branch names should be short and descriptive, e.g. feat/scaffold,
  feat/db-layer, feat/sidebar, feat/editor, feat/markdown, feat/delete.
- After opening a pull request, always stop and wait for the user to review
  and approve before merging. Never merge a PR autonomously.
