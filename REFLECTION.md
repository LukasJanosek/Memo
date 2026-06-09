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

---

# Sidebar Pill-Style Navigation

## Prompt used

Update the sidebar styling to match a pill-style navigation pattern.
Sidebar background
Set the sidebar background color to #F9F8F7.
Document row hover — pill style
When a document row is hovered, apply a pill-shaped highlight:

Background #E9E8E8
Rounded corners — use rounded-xl for a well-rounded pill (match the softness in the reference image)
The pill should have small horizontal margin on both sides (e.g. mx-2) so there is a visible gap between the pill edge and the sidebar edge — the pill should not bleed to the sidebar walls
Vertical padding inside the row should give it enough height to feel like a button (e.g. py-2)

Delete button

Hidden by default (opacity-0)
Visible only on row hover (group-hover:opacity-100)
Color #8E8B87
No background or border — icon sits inline at the trailing end of the row
Use Tailwind group on the row element and group-hover:opacity-100 on the delete button

Apply transition-colors or transition-opacity where appropriate for smooth hover feedback.

---

# Sidebar Document Border Radius

## Prompt used

Document border-radius in sidebar is --radius-lg, change it to --radius-md in order to align styling with other elements.

---

# Sidebar Delete Button Hover Background

## Prompt used

Currently delete button only has an icon, but no background color. Hover background color should be D2D1D1 in order for it to look like a button.

---

# Document Not Found Empty State

## Prompt used

Replace the generic "Document not found" text on the deleted document route with a proper empty state page.
Layout
Centered on the page, both horizontally and vertically. Content stacked vertically with consistent gap between icon, heading, body text, and button.
Icon
Use the Material Symbols visibility_off icon.

Copy

Heading or primary line: "Looks like this document has been deleted or never existed."
No secondary body text needed.

Button

Label: "Go to workspace" — navigates to /
Match the exact styles of the confirm button in the delete modal (same size, shape, padding, font weight, border radius)
Override the color to var(--color-blue-600) instead of red — background, hover state, and focus ring all use blue

---

# Edit/Preview Segmented Control

## Prompt used

Update the Edit/Preview mode toggle in the document editor to a proper segmented control.
Size
Increase font size from 12px to 14px (text-sm). Both tabs must have equal padding — use px-4 py-1.5 or equivalent — so both feel like tappable targets, not just labels.
Both states must look like buttons

Active tab: filled background (keep current style), same font weight as now
Inactive tab: no fill, but same shape, same padding, same font size — add a subtle hover background (e.g. hover:bg-gray-100) so it reads as interactive
Do not render the inactive tab as plain unstyled text

Wrapper
Both tabs should sit inside a shared rounded container (e.g. bg-gray-100 rounded-lg p-1) to make the segmented control feel like a single cohesive unit, consistent with the Preview pill already visible in the screenshot.
No other changes to editor layout or functionality.
