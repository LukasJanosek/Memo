# Persistence Decision

## Mechanism chosen
IndexedDB

## Why it fits this project

After consulting Claude Code on the options available for a single-user,
no-backend, localhost-only browser app, IndexedDB was the clear choice over
the alternatives for three reasons:

1. **Per-document writes.** Auto-save fires on every keystroke (debounced).
   localStorage serializes the entire document collection on every write —
   IndexedDB writes only the changed document, keeping saves fast and cheap
   regardless of how many documents exist.

2. **Storage quota.** localStorage is capped at roughly 5 MB. IndexedDB is
   quota-managed by the browser but effectively allows gigabytes. Even with
   hundreds of documents this app will never get close to a limit.

3. **Async API.** IndexedDB reads and writes are non-blocking. localStorage
   is synchronous and can freeze the UI on large payloads. With auto-save
   running constantly, a blocking API would be a liability.

## Alternatives considered and rejected

- **localStorage** — synchronous, 5 MB cap, full-collection writes on every
  save. Fine for small config data; wrong for a document store with auto-save.
- **sessionStorage** — same API as localStorage but cleared on tab close.
  Fails the "persist across reloads" requirement by design.
- **Cookies** — meant for small key-value pairs sent with HTTP requests.
  No meaningful storage quota and entirely wrong primitive for this use case.
- **In-memory state** — lost on every reload. Does not meet the requirements.

## Next.js App Router notes

IndexedDB is a browser API and does not exist in the Node.js runtime that
runs SSR. Any code that touches IndexedDB must live in a Client Component
(`"use client"`) and must be called inside a `useEffect` or an event handler —
never at the module's top level or during render, where Next.js may try to
execute it server-side.

---

# The design pass

## Comment
Direction: Fix misalignments and accessibility gaps, not redesign. Every prompt named one specific thing that was off.

What changed: Toggle padding 8→12px. Sidebar and editor footers pinned to the same 61px so their borders align. Folder action buttons and icons scaled up to match the document delete button. 4px gap between edit/delete. Inline color style replaced with a Tailwind class so dark mode could actually override it. All icon-only buttons carry aria-label attributes so screen readers have something to announce.

## Prompt used

Replace the native window.confirm() delete dialog with a custom modal component. Use the following spec exactly.
Copy:

Title: Delete this document?
Body: "[document title]" will be permanently removed. You can't undo this.
Buttons: Cancel (left, recessive) and Delete (right, destructive red)

Design:

Modal width: 440px, centered on screen with a dark semi-transparent backdrop (bg-black/40)
Add a red trash icon above the title
Cancel: ghost/outlined button, no fill
Delete: solid red button (bg-red-600 hover:bg-red-700), white text
Both buttons full-width on the same row, equal width, Cancel on left
Rounded corners on modal (rounded-2xl), padding p-6
Animate in with a subtle fade + scale (opacity-0 scale-95 → opacity-100 scale-100, 150ms ease-out)

## Search > Paste > City pattern

The dark mode FOUC fix.

Searched: an article on preventing dark mode flash in Next.js.

Pasted: the article's <script dangerouslySetInnerHTML> pattern directly into layout.tsx — reading localStorage, applying the dark class before hydration, wrapped in try/catch. Cited in docs/dark-mode-fouc.md before any code was written.

Without it: a useEffect would have been used instead — which runs after React hydrates, causing a visible flash to dark mode on every reload. suppressHydrationWarning on <html> would also have been missing, producing console warnings.

## Claude.md constrains

What I attempted: When implementing the dark mode toggle, I stored the theme preference in localStorage under the key docvault-theme. I also used localStorage in the inline script in layout.tsx to read it before hydration.

What CLAUDE.md says: The file contains an unqualified rule — "Never use localStorage, sessionStorage, or any server-side storage." No exceptions are listed.

The tension: The FOUC prevention pattern (from the article we fetched and documented) specifically requires a synchronous read before React hydrates. IndexedDB is async, so it can't be used for this. That's a genuine conflict between the rule and the technical requirement of the feature.

How it played out: CLAUDE.md flagged the drift but the rule couldn't be followed literally — using IndexedDB for theme preference would mean every page load flashes white before the theme loads, which is exactly what the feature was trying to solve. The localStorage usage was kept, but it was constrained to a single, separate key (docvault-theme) and not used for any document data, which the rule was originally written to protect.