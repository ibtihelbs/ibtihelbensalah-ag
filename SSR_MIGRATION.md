# Vite → SSR Migration Guide

## What Changed

| File | Change |
|---|---|
| `src/main.tsx` | **Replaced** by `src/entry-client.tsx` (uses `hydrateRoot`) |
| `src/router.tsx` | Exports `routes` array instead of a `router` instance |
| `src/entry-server.tsx` | **New** — server render function using `renderToPipeableStream` |
| `server.ts` | **New** — Express server (dev + prod) |
| `index.html` | Added `<!--ssr-outlet-->` inside `#root`, points to `entry-client.tsx` |
| `vite.config.ts` | Added `ssr` block |
| `package.json` | New scripts, added `express` + `@types/express` |
| `src/context.tsx` | `useEffect` SSR-safe (no change needed, included for reference) |

---

## Setup

```bash
npm install
```

---

## Development (with HMR)

```bash
npm run dev
```

Vite's dev server runs inside Express. Hot module replacement works as normal.

---

## Production Build

```bash
npm run build
```

This runs two Vite builds:

1. **`build:client`** → `dist/client/` — static assets + `index.html`
2. **`build:server`** → `dist/server/` — SSR bundle (`entry-server.js`)

Then start the server:

```bash
npm start
```

---

## How It Works

```
Browser request
      │
      ▼
 Express server.ts
      │
      ├─ Reads index.html template
      ├─ Calls render(request) from entry-server.tsx
      │       │
      │       ├─ createStaticHandler resolves route
      │       ├─ createStaticRouter builds router state
      │       └─ renderToPipeableStream → Node stream
      │
      ├─ Writes HTML before <!--ssr-outlet-->
      ├─ Pipes React stream (HTML chunks)
      └─ Appends closing HTML after stream ends

Client receives full HTML (SEO ✓, fast FCP ✓)
      │
      ▼
 entry-client.tsx
      └─ hydrateRoot() attaches React to existing DOM (no re-render)
```

---

## SSR-Safe Code Rules

React runs your components **on the server too**. Follow these rules:

### ✅ Safe
```tsx
// Browser APIs inside useEffect — only runs on client
useEffect(() => {
  document.title = "Hello";
}, []);
```

### ❌ Unsafe — will crash on server
```tsx
// Top-level browser globals
const width = window.innerWidth; // ReferenceError on server

// Direct DOM in render
document.querySelector("body")?.classList.add("dark"); // ReferenceError
```

### Fix pattern
```tsx
const isClient = typeof window !== "undefined";
const width = isClient ? window.innerWidth : 0;
```

---

## Render and Onrender.com Deployment

1. Set the **Start Command** to `npm start`
2. Set **Build Command** to `npm run build`
3. Set `NODE_ENV=production` in environment variables

The server listens on `process.env.PORT` (Render sets this automatically).
