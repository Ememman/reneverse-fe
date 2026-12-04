# Reneverse

A modern **Next.js** frontend for discovering and reading manhwa, manga, and manhua, powered by the `reneverse-be` NestJS API (live MangaDex + MySQL auth/library).

## Features

- **Browse & Search** — Filter by type (`manga`, `manhwa`, `manhua`, `comic`), status, and genre.
- **Open Webtoon Reader** — Read chapters freely without logging in, with customizable reading width, image proxy support, keyboard shortcuts (`←` / `→`), and back-to-top navigation.
- **Optional Account Sync** — Sign up or sign in to bookmark series, track reading history, and continue reading across devices.
- **Polished UI** — 3D sculpted **R** logo & favicon, Framer Motion animations, Gravity UI icons, custom animated dropdowns, and loading skeletons.

## Quick Start

### Prerequisites

- **Node.js** 20+
- Access to the `reneverse-be` API (default `https://reneverse-be.onrender.com/api`)

### 1. Configure Environment

```bash
cp frontend/.env.example frontend/.env.local
```

Set `NEXT_PUBLIC_API_URL` in `frontend/.env.local`:

```env
NEXT_PUBLIC_API_URL=https://reneverse-be.onrender.com/api
```

### 2. Install & Run

```bash
npm --prefix frontend install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

## Scripts

| Command | Description |
| --- | --- |
| `npm run dev` | Start Next.js dev server (`http://localhost:3000`) |
| `npm run build` | Run TypeScript check and production build |
| `npm run lint` | Run ESLint |

## Tech Stack

- **Next.js 16** (App Router, React 19, TypeScript)
- **Tailwind CSS v4**
- **Framer Motion** · **Gravity UI Icons** · **React Loading Skeleton**

## Contributing & License

See [CONTRIBUTING.md](CONTRIBUTING.md) and [SECURITY.md](SECURITY.md). Licensed under the [MIT License](LICENSE).
