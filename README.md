# Reneverse

A modern, multi-source digital comics discovery, reading, and community platform for **manga, manhwa, manhua, webtoons, comics, graphic novels, doujinshi, and one-shots** — built with **Next.js 16**, **React 19**, **TypeScript**, and **Tailwind CSS v4**, powered by the `reneverse-be` NestJS + MongoDB API.

[![Live Demo](https://img.shields.io/badge/Live-reneverse--fe--eight.vercel.app-8b5cf6?style=flat-square&logo=vercel&logoColor=white)](https://reneverse-fe-eight.vercel.app/)
[![Next.js](https://img.shields.io/badge/Next.js-16-000000?style=flat-square&logo=nextdotjs&logoColor=white)](https://nextjs.org/)
[![React](https://img.shields.io/badge/React-19-149eca?style=flat-square&logo=react&logoColor=white)](https://react.dev/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5-3178c6?style=flat-square&logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![Tailwind CSS](https://img.shields.io/badge/Tailwind-v4-06b6d4?style=flat-square&logo=tailwindcss&logoColor=white)](https://tailwindcss.com/)
[![License: MIT](https://img.shields.io/badge/License-MIT-22c55e?style=flat-square)](LICENSE)

---

## Live Deployments

| Service | Platform | URL |
| --- | --- | --- |
| **Frontend (`reneverse-fe`)** | Vercel | [https://reneverse-fe-eight.vercel.app](https://reneverse-fe-eight.vercel.app/) |
| **Backend API (`reneverse-be`)** | Render | `https://reneverse-be.onrender.com/api` |

---

## Features

### Multi-Source Discovery & Advanced Browse
- **Multi-Provider Catalog** — Search and discover titles across **MangaDex**, **AniList** (GraphQL metadata + official outbound links), or **All Sources** with canonical duplicate merging.
- **Expanded Formats** — Browse `Manga`, `Manhwa`, `Manhua`, `Webtoon`, `Western Comic`, `Graphic Novel`, `Doujinshi`, and `One-shot`.
- **Advanced Filters** — Filter by content type, publication status, genre, multi-tag groups (`Genres`, `Themes`, `Formats`), content rating, release year, and sort order (`Latest`, `Popular`, `Highest Rated`, `Newest`, `Title A–Z`).
- **Instant Navbar Search** — Debounced live results with keyboard shortcut (`/`) and dissolve-clear control.

### Reader Experience
- **Guest & Account Reading** — Open chapters immediately without signing in, or sign in to sync progress across devices.
- **Webtoon & Paged Modes** — Switch between vertical webtoon scroll and single-page view, adjust reader width (`Compact`, `Standard`, `Wide`), and dim brightness (`100%`, `85%`, `70%`).
- **Chapter Controls** — Keyboard navigation (`←` / `→`), chapter picker dropdown, broken-page retry recovery, back-to-top button, and one-click **Favorite Chapter** toggle.
- **Chapter Comments** — Per-chapter threaded comments with replies, spoiler masking (click-to-reveal), edit/delete, sorting (`Newest`, `Top`, `Oldest`), and live Socket.IO updates.

### Personal Library & Reader Profile
- **My Library** — Manage **Bookmarks**, **Favorite Chapters**, **Continue Reading**, and grouped **Reading History** (with per-item or full clear).
- **Reader Stats & Ranks** — Track reading streaks, chapters read/completed, and rank progression.
- **Content Rating & Safety Controls** — Server-enforced content-rating preferences (`Safe`, `Teen`, `Mature 17+`, `Adult 18+` with age verification) and optional mature-cover blur.
- **Custom Profile Avatar** — Built-in 1:1 interactive crop & zoom avatar uploader displayed across discussions and chapter comments.

### Community Discussions & Reactions
- **Global & Series Discussions** — Create and browse discussion threads across categories (`General`, `Theory`, `Recommendation`, `Review`, `Question`) with custom `#tags`, search, and real-time updates.
- **Animated Emoji Reactions** — Hover-triggered reaction dock with white pill hover tooltips, searchable categorized emoji browser, click burst animations, and single-reaction-per-user switching.

### High-Craft Motion & UI
- Custom 3D sculpted **R** logo & favicon, 3D tilt manga cards, card-stack hover fan, gooey quick-action menu, avatar group hover fan, self-drawing SVG checkboxes & checkmarks, confetti bursts, toast notifications, error shake feedback, and reduced-motion support.

---

## Tech Stack

| Layer | Technologies |
| --- | --- |
| **Framework** | Next.js 16 (App Router, Turbopack, Cache Components), React 19, TypeScript 5 |
| **Styling & Motion** | Tailwind CSS v4, Framer Motion, Gravity UI Icons, React Loading Skeleton |
| **Real-Time** | Socket.IO Client (live discussions, replies, comments, and reactions) |
| **Backend (`reneverse-be`)** | NestJS 12, MongoDB + Mongoose, JWT Auth, MangaDex API, AniList GraphQL API |

---

## Project Structure

```text
reverse-fe/
├── frontend/
│   ├── public/                  # Static assets
│   └── src/
│       ├── app/                 # Next.js App Router pages (/, /browse, /discussions, /library, /manga/[id], /profile, /login, /register)
│       ├── components/          # Feature-organized UI (auth, browse, chat, discussions, library, manga, reactions, reader)
│       ├── lib/                 # API client, endpoints, auth session store, formatting, validation, Socket.IO client
│       └── types/               # Shared TypeScript domain & API types
├── CONTRIBUTING.md
├── SECURITY.md
└── LICENSE
```

---

## Quick Start

### Prerequisites

- **Node.js** 20+
- Access to a running `reneverse-be` API (local `http://localhost:3001/api` or hosted `https://reneverse-be.onrender.com/api`)

### 1. Configure Environment

```bash
cp frontend/.env.example frontend/.env.local
```

Set `NEXT_PUBLIC_API_URL` in `frontend/.env.local`:

```env
# Hosted backend
NEXT_PUBLIC_API_URL=https://reneverse-be.onrender.com/api

# Or local backend development
# NEXT_PUBLIC_API_URL=http://localhost:3001/api
```

### 2. Install & Run

```bash
npm --prefix frontend install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

---

## Scripts

| Command | Description |
| --- | --- |
| `npm run dev` | Start Next.js development server (`http://localhost:3000`) |
| `npm run build` | Run TypeScript type-check and production build |
| `npm run lint` | Run ESLint across the frontend codebase |

---

## Deployment

### Frontend (Vercel)
1. Import this repository in **Vercel** and set the **Root Directory** to `frontend`.
2. Add the environment variable:
   - `NEXT_PUBLIC_API_URL=https://reneverse-be.onrender.com/api`
3. Deploy — Vercel automatically builds and publishes production and preview deployments.

### Backend CORS Configuration (Render)
In **Render Dashboard → `reneverse-be` → Environment**, configure `CORS_ORIGIN` to allow your production domain, Vercel preview deployments, and local dev:

```text
https://reneverse-fe-eight.vercel.app,https://reneverse-*.vercel.app,http://localhost:3000
```

---

## Contributors

Developed by:
- **Emman** — [@Ememman](https://github.com/Ememman)
- **Kurt** — [@KurtEmprese](https://github.com/KurtEmprese)
- **Danica** — [@kotaiai](https://github.com/kotaiai)

---

## Contributing & License

See [CONTRIBUTING.md](CONTRIBUTING.md) and [SECURITY.md](SECURITY.md). Licensed under the [MIT License](LICENSE).
