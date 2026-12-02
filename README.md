# MANHWA

Full-stack Manhwa discovery and reading platform scaffolded with **Next.js** (frontend) and **NestJS** (backend).

## Repository Structure

```text
MANHWA/
├── .github/
│   ├── ISSUE_TEMPLATE/
│   │   ├── bug_report.yml
│   │   ├── config.yml
│   │   ├── feature_request.yml
│   │   └── task.yml
│   └── PULL_REQUEST_TEMPLATE.md
├── backend/                     # NestJS REST API (TypeScript, Vitest, Oxlint)
│   ├── src/
│   │   ├── manhwa/              # Manhwa domain module (controller, service, DTO, entity)
│   │   ├── app.controller.ts    # /api/health endpoint
│   │   ├── app.module.ts
│   │   └── main.ts              # Global /api prefix + CORS setup (port 4000)
│   ├── test/                    # E2E tests
│   └── .env.example
├── frontend/                    # Next.js App Router (TypeScript, Tailwind CSS)
│   ├── src/
│   │   ├── app/
│   │   │   ├── manhwa/[slug]/   # Series detail & chapters page
│   │   │   ├── layout.tsx       # Root layout with navigation
│   │   │   └── page.tsx         # Featured catalog page
│   │   ├── components/          # Reusable UI components (Navbar, ManhwaCard)
│   │   ├── lib/                 # Typed NestJS API client
│   │   └── types/               # Frontend domain TypeScript types
│   └── .env.example
└── package.json                 # Convenience root scripts
```

## Prerequisites

- **Node.js** 20+ (tested on Node 24)
- **npm** 10+

## Getting Started

### 1. Environment Variables

Copy the example environment files if you want to customize ports or URLs:

```bash
cp backend/.env.example backend/.env
cp frontend/.env.example frontend/.env.local
```

### 2. Install Dependencies

Dependencies are installed separately in each app:

```bash
npm --prefix backend install
npm --prefix frontend install
```

### 3. Run in Development

Start the NestJS API (defaults to `http://localhost:4000/api`) and Next.js frontend (defaults to `http://localhost:3000`) in separate terminals:

```bash
# Terminal 1 — Backend (NestJS)
npm run dev:backend

# Terminal 2 — Frontend (Next.js)
npm run dev:frontend
```

## Starter API Endpoints

| Method | Endpoint | Description |
| --- | --- | --- |
| `GET` | `/api/health` | Service health check |
| `GET` | `/api/manhwa` | List Manhwa catalog (optional `?search=`, `?genre=`, `?status=`) |
| `GET` | `/api/manhwa/:slug` | Get Manhwa details and chapter list by slug |

## Verification Commands

```bash
# Build both apps
npm run build

# Lint both apps
npm run lint

# Run backend unit & E2E tests
npm run test:backend
npm run test:backend:e2e
```

## Contributing

Please use the provided GitHub templates when opening an [issue](.github/ISSUE_TEMPLATE) or submitting a [pull request](.github/PULL_REQUEST_TEMPLATE.md).
