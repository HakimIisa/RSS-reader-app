# Auth & Database Implementation Changelog

Summary of all changes made to implement authentication and server-side persistence.
Stack: **Better Auth** + **Drizzle ORM** + **better-sqlite3 (SQLite)**.

---

## New Files Created

### Database (`src/db/`)

**`src/db/schema.js`**
Drizzle ORM schema for SQLite. Defines all database tables:
- Better Auth core tables: `user`, `session`, `account`, `verification`
- `user` includes admin plugin fields: `role`, `banned`, `banReason`, `banExpires`
- `session` includes `impersonatedBy` for admin plugin
- App-specific tables:
  - `user_feeds` — per-user RSS feed URLs
  - `user_saved_articles` — user bookmarks (articleUrl, title, source, savedAt)
  - `user_article_tags` — AI-generated tags stored as JSON string per user per article

**`src/db/index.js`**
Drizzle client initialization. Opens `aura.db` with `better-sqlite3` and enables WAL mode for better read concurrency.

**`src/db/seed.js`**
One-time script to provision the first admin user directly into the database.
Uses Better Auth's internal scrypt password hashing (`better-auth/dist/crypto/password.mjs`).
Run with: `npx tsx src/db/seed.js`
Configurable via env vars: `SEED_EMAIL`, `SEED_PASSWORD`, `SEED_NAME`.

---

### Auth (`src/lib/`)

**`src/lib/auth.js`**
Better Auth server configuration:
- Drizzle adapter with SQLite provider
- Email/password provider with `disableSignUp: true` (no public registration)
- `admin` plugin enabled
- `nextCookies` plugin for Next.js App Router cookie compatibility

**`src/lib/auth-client.js`**
Better Auth React client (`better-auth/react`).
Exports `signIn`, `signOut`, `useSession` for use in client components.
Includes `adminClient` plugin.

---

### Auth API Route

**`src/app/api/auth/[...all]/route.js`**
Better Auth catch-all route handler. Exports `GET` and `POST` via `toNextJsHandler`.

---

### User API Routes (`src/app/api/user/`)

**`src/app/api/user/feeds/route.js`**
- `GET` — returns the authenticated user's subscribed feed URLs from DB
- `POST` — adds a new feed URL for the user (duplicate check included)
- `DELETE` — removes a feed URL for the user

**`src/app/api/user/saved/route.js`**
- `GET` — returns all saved articles for the authenticated user
- `POST` — toggles a single article save/unsave, **or** bulk-imports an array of articles (used for first-login migration)

**`src/app/api/user/tags/route.js`**
- `GET` — fetches cached AI-generated tags for a list of article URLs (`?urls=...`)
- `POST` — upserts a tags mapping (`{ [articleUrl]: string[] }`) for the authenticated user

---

### Login Page

**`src/app/login/page.js`**
Login page with email/password form.
- `useSearchParams` is isolated in a child component wrapped in `<Suspense>` (required by Next.js App Router)
- On success, redirects to the `?next=` param or `/`

---

### Auth UI Component

**`src/components/AuthButton.js`**
Displays the signed-in user's name and a sign-out button in the header.
Uses `useSession()` from the Better Auth React client.
On sign-out, redirects to `/login`.

---

### Route Protection

**`middleware.js`** (project root)
Protects all non-public routes. Checks for the `better-auth.session_token` cookie.
If absent, redirects to `/login?next=<original-path>`.
Public paths: `/login`, `/api/auth/*`.
Uses cookie-based check (not `auth.api.getSession`) to avoid Edge Runtime incompatibility with `better-sqlite3`.

---

### Config Files

**`drizzle.config.js`**
Drizzle Kit config: SQLite dialect, schema at `src/db/schema.js`, output at `./drizzle`, DB at `./aura.db`.

**`.env.local`**
Created with placeholders:
```
BETTER_AUTH_SECRET=<replace-with-random-secret>
BETTER_AUTH_URL=http://localhost:3000
```

---

## Modified Files

### `src/app/api/analyze-tags/route.js`
- Added session authentication check (returns 401 if unauthenticated)
- Tags are now fetched from DB first (cache hit) before calling Ollama
- New tags are persisted to `user_article_tags` table (per user) after generation
- Removed reliance on client-side localStorage tag caching

### `src/app/page.js`
- Removed `StorageControl.getFeeds()` — feeds now loaded from `GET /api/user/feeds` on mount
- Removed direct `StorageControl.saveFeeds()` calls — FeedManager handles server sync
- Saved articles hydrated into Zustand from `GET /api/user/saved` on mount
- Added first-login migration: detects `savedArticles` in `aura-global-storage` localStorage key, bulk-POSTs them to `/api/user/saved`, then clears that key
- `handleToggleSaved` now calls `toggleSaved` (Zustand optimistic update) then POSTs to `/api/user/saved` in the background; reverts on failure
- Passes `initialFeeds={feedUrls}` and `onSettingsChange` to `FeedManager`
- Passes `onToggleSaved` prop to each `StoryCard`
- Article tags no longer read from/written to localStorage

### `src/components/FeedManager.js`
- Removed `StorageControl.getFeeds()` / `StorageControl.saveFeeds()` calls
- Accepts `initialFeeds` prop (from server) as initial state; syncs when prop changes
- `handleAdd` now POSTs to `/api/user/feeds`; updates local state only on success
- `handleRemove` now DELETEs from `/api/user/feeds`
- `maxCards` display limit still uses `StorageControl` (localStorage) — unchanged

### `src/components/StoryCard.js`
- Removed direct `toggleSaved(link)` call from Zustand store
- Now accepts `onToggleSaved` prop from parent (`page.js`) for the save/unsave action
- Reads `savedArticles` and `readArticles` from Zustand (unchanged) for display state
- Removed `toggleSaved` from the destructured store imports

### `src/components/Header.js`
- Added `import AuthButton from "@/components/AuthButton.js"`
- Renders `<AuthButton />` inside `.nav-actions`

### `src/store/useStore.js`
- Added `hydrateSaved(urls)` action — sets `savedArticles` from server data on load
- `partialize` option added to `persist` config: only `readArticles` and `activeView` are written to localStorage; `savedArticles` is excluded (server is now source of truth)

### `src/app/globals.css`
Added styles for:
- `.login-page`, `.login-card`, `.login-brand`, `.login-subtitle` — login page layout
- `.login-form`, `.form-group`, `.form-group input` — form elements
- `.login-error` — error message styling
- `.login-btn` — submit button
- `.auth-button`, `.auth-user` — header auth display

### `.gitignore`
Added:
```
aura.db
aura.db-shm
aura.db-wal
```

---

## Package Changes (`package.json`)

### Added dependencies
- `better-auth` — authentication library
- `drizzle-orm` — ORM for SQLite
- `better-sqlite3` — SQLite native driver

### Added devDependencies
- `drizzle-kit` — Drizzle schema push / migration CLI
- `@types/better-sqlite3` — TypeScript types

---

## Architecture Notes

### What is stored in the database
| Data | Table |
|---|---|
| RSS feed subscriptions | `user_feeds` |
| Saved/bookmarked articles | `user_saved_articles` |
| AI-generated article tags | `user_article_tags` |
| Auth state | Better Auth core tables |

### What remains in localStorage
| Data | Key |
|---|---|
| Read article URLs | Zustand (`aura-global-storage → readArticles`) |
| Active view filter | Zustand (`aura-global-storage → activeView`) |
| Max cards display limit | `aura_max_cards` via StorageControl |

### Optimistic update pattern (saved articles)
1. User clicks save → `toggleSaved(url)` updates Zustand immediately (UI updates instantly)
2. `POST /api/user/saved` fires in the background
3. If the server call fails, `toggleSaved(url)` is called again to revert

### First-login migration
On first mount after sign-in, `page.js` checks localStorage for any previously saved articles (`aura-global-storage → savedArticles`). If found, they are bulk-posted to `/api/user/saved` and then cleared from localStorage. Feeds, read articles, and tags are not migrated.

---

## Getting Started

```bash
# 1. Fill in your secret in .env.local
# 2. Push schema to DB (already done, re-run if schema changes)
npx drizzle-kit push

# 3. Start the dev server
npm run dev

# 4. Provision your user account (server must be running)
npx tsx src/db/seed.js
# or with custom credentials:
SEED_EMAIL=you@example.com SEED_PASSWORD=yourpassword npx tsx src/db/seed.js

# 5. Sign in at http://localhost:3000/login
```
