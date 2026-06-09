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

# Custom Delete Modal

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

Behavior:

Clicking Cancel or the backdrop closes the modal without deleting
Clicking Delete executes the deletion and closes the modal
Trap focus inside the modal while open
Escape key triggers Cancel
