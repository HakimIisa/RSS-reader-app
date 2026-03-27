@AGENTS.md

# Project: Aura RSS Reader

A Next.js 16 App Router RSS reader with local AI features powered by Ollama.

## Stack
- **Framework**: Next.js 16.2.1 (App Router) + React 19
- **State**: Zustand with `persist` middleware → localStorage key `aura-global-storage`
- **Storage**: `StorageControl` in `src/lib/storage.js` (direct localStorage — feeds, max cards, tags)
- **AI**: Ollama local API at `http://127.0.0.1:11434` (default model: `llama3`)
- **Styling**: CSS in `src/app/globals.css` (no Tailwind, no CSS modules)
- **Icons**: `lucide-react`
- **Validation**: `zod`

## Architecture

### Data flow
1. `page.js` fetches RSS feeds via `POST /api/feeds`
2. Stories are AI-tagged via `POST /api/analyze-tags` (Ollama) — cached in localStorage
3. Daily briefing generated via `POST /api/generate-report` (Ollama)
4. View filtering (All/Today/Week/Unread/Saved) is handled in `page.js` using Zustand store

### Key files
- `src/app/page.js` — main page, all feed/tag/report state lives here
- `src/store/useStore.js` — Zustand store: `readArticles`, `savedArticles`, `activeView`
- `src/lib/storage.js` — `StorageControl`: feeds, maxCards, tags (localStorage)
- `src/lib/ollama.js` — `OllamaService`: tag generation, daily report, model listing
- `src/app/api/feeds/route.js` — RSS fetch/parse route
- `src/app/api/analyze-tags/route.js` — Ollama tag analysis route
- `src/app/api/generate-report/route.js` — Ollama daily report route

### localStorage keys
- `aura_feeds` — array of RSS feed URLs
- `aura_max_cards` — max stories to display (default 30)
- `aura_tags` — `{ [articleUrl]: string[] }` tag cache
- `aura-global-storage` — Zustand persist (readArticles, savedArticles, activeView)

## Dev commands
```
npm run dev    # start dev server
npm run build  # production build
npm run lint   # eslint
```

## Important notes
- Ollama must be running locally for AI features; `OllamaService.spawnOllama()` can start it
- All components are client components (`"use client"`) — no RSC data fetching patterns
- Always read `node_modules/next/dist/docs/` before using Next.js APIs (see AGENTS.md)
