# Authentication & Database Implementation Roadmap

This roadmap outlines the steps to implement authentication and user-specific data persistence for the Aura RSS Reader using **SQLite** (`better-sqlite3`), **Drizzle ORM**, and **Better Auth**. This stack is local-first with zero cloud dependencies.

## Architecture Overview

### What goes in the database
| Data | Table |
|---|---|
| Subscribed feed URLs | `user_feeds` |
| Saved articles (bookmarks) | `user_saved_articles` |
| AI-generated tags | `user_article_tags` |
| Auth core (users, sessions) | Better Auth managed tables |

### What stays in localStorage (unchanged)
| Data | Key |
|---|---|
| Read status | Zustand persist (`readArticles`) |
| Active view filter | Zustand persist (`activeView`) |
| Max cards setting | `aura_max_cards` |

**RSS articles are always fetched live — no article caching in the database.**

### Authorization model
Closed/private app. **Public sign-up is disabled.** User accounts are provisioned manually by the admin via a seed script.

---

## Phase 1: Database Setup (SQLite + Drizzle)

1. **Install dependencies**
   ```bash
   npm install drizzle-orm better-sqlite3 better-auth
   npm install -D drizzle-kit @types/better-sqlite3
   ```

2. **Create `.env.local`** with the required Better Auth variables:
   ```
   BETTER_AUTH_SECRET=<random-32+-character-secret>
   BETTER_AUTH_URL=http://localhost:3000
   ```
   No `DATABASE_URL` needed — SQLite uses a local file path directly in code.

3. **Auto-generate the Better Auth schema** (avoids manual field errors):
   ```bash
   npx better-auth generate
   ```
   Copy the output into `src/db/schema.js` as the auth table definitions.

4. **Add app-specific tables** to `src/db/schema.js`:
   - `user_feeds` — `(id, userId FK, feedUrl TEXT, addedAt INTEGER)`
   - `user_saved_articles` — `(id, userId FK, articleUrl TEXT, articleTitle TEXT, articleSource TEXT, savedAt INTEGER)`
   - `user_article_tags` — `(id, userId FK, articleUrl TEXT, tags TEXT, updatedAt INTEGER)` — tags stored as a JSON string

5. **Create the Drizzle client** at `src/db/index.js`:
   ```js
   import { drizzle } from 'drizzle-orm/better-sqlite3';
   import Database from 'better-sqlite3';
   import * as schema from './schema';

   const sqlite = new Database('aura.db');
   export const db = drizzle(sqlite, { schema });
   ```
   `aura.db` is created automatically on first run.

6. **Create `drizzle.config.js`** at the project root using the SQLite dialect.

7. **Push schema to the database**:
   - Development: `npx drizzle-kit push` (safe to re-run, no migration history)
   - Before any deployment snapshot: `npx drizzle-kit generate` → `npx drizzle-kit migrate`

8. **Add `aura.db` to `.gitignore`** — it is a local data file, not source code.

---

## Phase 2: Authentication (Better Auth — Closed/Private)

1. **Configure the auth server** — create `src/lib/auth.js`:
   - Initialize Better Auth with the Drizzle adapter and the `db` instance from `src/db/index.js`
   - Enable the `admin` plugin to allow account management
   - Disable public sign-up (`disableSignUp: true` or equivalent)
   - Configure the email/password provider

2. **Create the catch-all API route** at `src/app/api/auth/[...all]/route.js`:
   ```js
   import { auth } from "@/lib/auth";
   export const GET = auth.handler;
   export const POST = auth.handler;
   ```

3. **Configure the client SDK** — create `src/lib/auth-client.js` using `createAuthClient`.

4. **Provision user accounts** via a one-time seed script at `src/db/seed.js`. Run it with:
   ```bash
   npx tsx src/db/seed.js
   ```
   No self-registration UI is needed or built.

---

## Phase 3: Application Integration & State Migration

Each step below is independently testable. Complete them in order.

### Step 1: Route protection
Add `middleware.js` at the project root. Intercept all non-auth routes and redirect unauthenticated users to `/login`. This is the primary protection mechanism — **do not** use `auth.api.getSession()` inside `page.js` directly, as `page.js` is a Client Component (`"use client"`) and cannot call server-only APIs.

> **Note for Next.js 16**: If you do need `headers()` anywhere in a Server Component, it is now an async function: `const h = await headers(); auth.api.getSession({ headers: h })`.

### Step 2: Login UI
Create `src/app/login/page.js` — a minimal login form using the auth client's `signIn.email()` and `signOut()` methods.

### Step 3: Session provider
If Better Auth's React client requires a `<SessionProvider>`, wrap `src/app/layout.js` with it.

### Step 4: Auth UI in header
Create `src/components/AuthButton.js` using `useSession()` to display the signed-in user's name and a sign-out button. Add it to `src/components/Header.js`.

### Step 5: Feed management → database
- Add user-scoped API routes: `GET /api/user/feeds`, `POST /api/user/feeds`, `DELETE /api/user/feeds`
- Update `src/components/FeedManager.js` to call these routes instead of `StorageControl.saveFeeds()` / `StorageControl.getFeeds()`
- Update `src/app/page.js` to load the user's feeds from the server on mount

### Step 6: AI tags → database (user-specific)
- Update `POST /api/analyze-tags` to write generated tags to `user_article_tags` (keyed by `userId` + `articleUrl`) instead of returning them to the client for localStorage caching
- Add `GET /api/user/tags?urls=...` for the client to retrieve cached tags per session
- Remove `StorageControl.getStoredTags()` / `saveStoredTags()` usage

### Step 7: Saved articles → database (optimistic updates)
- Add `GET /api/user/saved` and `POST /api/user/saved` routes
- On app load: fetch the user's saved articles from the server and hydrate Zustand's `savedArticles`
- On `toggleSaved(url)`: update Zustand immediately (optimistic), then fire a background request to `/api/user/saved`
- Remove `savedArticles` from Zustand's `persist` config (the server is now the source of truth)
- `readArticles` and `activeView` remain in localStorage — no change needed

### Step 8: First-login migration (saved articles only)
After a successful sign-in:
1. Check localStorage key `aura-global-storage` for existing `savedArticles`
2. If non-empty, bulk-POST them to `/api/user/saved`
3. Clear only the `savedArticles` key from the stored Zustand state

Do **not** migrate `readArticles`, feed URLs, or AI tags — users will configure their feeds fresh.

---

## File Checklist

### New files
- `src/db/schema.js` — Drizzle schema
- `src/db/index.js` — Drizzle + better-sqlite3 client
- `src/db/seed.js` — user provisioning script
- `drizzle.config.js` — Drizzle Kit config
- `src/lib/auth.js` — Better Auth server config
- `src/lib/auth-client.js` — Better Auth React client
- `src/app/api/auth/[...all]/route.js` — Better Auth handler
- `src/app/api/user/feeds/route.js`
- `src/app/api/user/saved/route.js`
- `src/app/api/user/tags/route.js`
- `src/app/login/page.js`
- `src/components/AuthButton.js`
- `middleware.js` (project root)
- `.env.local`

### Files to modify
- `src/app/layout.js` — add session provider if needed
- `src/app/page.js` — load feeds + hydrate saved articles from server on mount
- `src/components/FeedManager.js` — replace StorageControl with API calls
- `src/components/StoryCard.js` — make `toggleSaved` async (optimistic + background fetch)
- `src/components/Header.js` — add AuthButton
- `src/store/useStore.js` — remove `savedArticles` from persist; add server hydration
- `.gitignore` — add `aura.db`

### Files unchanged
- `src/lib/storage.js` — still used for `maxCards` and `readArticles`
- `src/lib/ollama.js`
- `src/app/api/feeds/route.js`
- `src/app/api/generate-report/route.js`
