<div align="center">
  <h1>Aura | Modern Local-First RSS Reader</h1>
  <p>A privacy-focused, AI-empowered RSS reader keeping your data safe and local.</p>
</div>

![Dashboard Screenshot](/screenshots/dashboard.png)

## ✨ Overview

Aura is a state-of-the-art RSS reader designed for power users who care about privacy. Built on Next.js 15, it leverages local LLMs (via Ollama) to automatically tag and summarize your news feeds without ever sending your reading habits to a cloud provider. Data is persisted entirely locally using SQLite and Drizzle ORM, with a closed-system authentication loop powered by Better Auth.

## 🚀 Features

- **Local AI Intelligence**: Automated article tagging and daily briefings powered by your local Ollama instance.
- **Zero Cloud Dependencies**: All data (feeds, saved articles, sessions, and AI tags) is securely stored locally in an incredibly fast SQLite database (`aura.db`).
- **Secure Private Authentication**: Closed-system authentication. Admin-only user provisioning keeps your instance strictly private.
- **Blazing Fast UI**: Built on the Next.js App Router with Zustand for optimistic UI updates. Reading stats and bookmarking feel instantaneous.
- **Dynamic Feed Management**: Subscribe to any standard RSS feed and instantly view parsed content in a beautiful masonry or grid layout.

---

## 📸 Screenshots

### The Dashboard
![Dashboard](/screenshots/dashboard.png)
*The main dashboard featuring a dark, glassmorphic UI, active filtered views, and AI-generated tags.*

### Feed Management
![Feed Management](/screenshots/feed-management.png)
*Manage your RSS sources cleanly from the settings panel.*

### Secure Login
![Login Screen](/screenshots/login.png)
*A sleek, secure entry point for authorized users.*

---

## 💻 Tech Stack

- **Framework:** Next.js (App Router)
- **Database:** SQLite (`better-sqlite3`)
- **ORM:** Drizzle ORM
- **Authentication:** Better Auth (Closed Registration / Admin Plugin)
- **State Management:** Zustand
- **AI Integration:** Local Ollama API

---

## 🛠️ Getting Started

### Prerequisites
- Node.js 18+
- [Ollama](https://ollama.ai/) installed locally and running in the background.

### Installation

1. Clone the repository and install dependencies:
```bash
npm install
```

2. Set up your environment variables by copying `.env.example` to `.env.local`:
```bash
BETTER_AUTH_SECRET=your_super_secret_key_here
BETTER_AUTH_URL=http://localhost:3000
```

3. Generate the Next.js build and database schema:
```bash
npx drizzle-kit push
```

4. Provision your initial admin user:
*(Note: Public sign-up is disabled for security. You must seed the account).*
```bash
npx tsx src/db/seed.js
```
*(Optionally customize via `SEED_EMAIL` and `SEED_PASSWORD` env vars).*

5. Start the development server:
```bash
npm run dev
```

6. Open [http://localhost:3000](http://localhost:3000) and sign in!
