# Dark Mode FOUC Reference

**Source:** https://notanumber.in/blog/fixing-react-dark-mode-flickering

## Why useEffect causes a flash in Next.js

When using SSR (e.g., with Next.js), the server doesn't know the user's preferred color scheme since it's not available in the document body — it only exists on the `window` object, which is unavailable server-side. As a result, the initial HTML renders with default (usually light) styles, and dark mode is only applied after hydration. If the JavaScript responsible for setting the theme (e.g., inside a `useEffect`) takes too long to execute, users will see the default light theme before it switches to dark mode, causing a visible flicker.