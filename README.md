# Memo

A personal, single-user document manager that stores everything locally in the browser — no account, no server, no sync.

![Memo workspace screenshot](docs/screenshot.png)

> **Add your screenshot:** open the app, take a screenshot of the workspace, save it as `docs/screenshot.png`, and commit the file.

---

## What it does

- **Write in Markdown** — documents are edited as plain text and rendered in a live Preview mode.
- **Organised with folders** — create named folders and drag documents into them. Folders are collapsible in the sidebar.
- **Always saved** — every keystroke is auto-saved to IndexedDB in the browser. There is no save button.
- **Trash & restore** — deleting a document moves it to Trash. Documents can be restored individually or the entire Trash can be emptied.
- **Dark mode** — a toggle at the bottom of the sidebar switches between light and dark themes. The preference persists across reloads.
- **Word count** — a live word count is displayed in the footer below the editor.
- **Search** — the sidebar search bar filters documents by title in real time.

All data is stored in the browser's IndexedDB. Nothing is sent to any server.

---

## Running locally

**Requirements:** Node.js 18 or later.

```bash
# 1. Install dependencies
npm install

# 2. Start the development server
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser.

---

## Optional tasks completed

| Task | Details |
|---|---|
| **Document word count** | Live count displayed in the editor footer, updating as you type. |
| **Dark mode toggle** | Class-based dark mode with a Sun/Moon toggle in the sidebar. Preference is persisted in `localStorage` and injected before hydration to prevent flash. |
| **Folder structure** | Folders are created and renamed inline. Documents can be dragged between folders or left ungrouped. |
| **Soft delete and trash** | Deleting a document moves it to a Trash section rather than removing it immediately. Documents can be restored or permanently deleted via Empty Trash. |

---

## Tech stack

- [Next.js 16](https://nextjs.org) (App Router)
- [TypeScript](https://www.typescriptlang.org)
- [Tailwind CSS v4](https://tailwindcss.com)
- [idb](https://github.com/jakearchibald/idb) — IndexedDB wrapper
- [marked](https://marked.js.org) — Markdown rendering
- [Lucide React](https://lucide.dev) — icons for the theme toggle
