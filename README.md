# MANHWA

Manhwa discovery and reading platform featuring a **Next.js** frontend. The backend API is maintained/implemented separately (to be added in `backend/` or connected via `NEXT_PUBLIC_API_URL`).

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
├── frontend/                    # Next.js App Router (TypeScript, Tailwind CSS)
│   ├── src/
│   │   ├── app/
│   │   │   ├── manhwa/[slug]/   # Series detail & chapters page
│   │   │   ├── layout.tsx       # Root layout with navigation
│   │   │   └── page.tsx         # Featured catalog page
│   │   ├── components/          # Reusable UI components (Navbar, ManhwaCard)
│   │   ├── lib/                 # Typed REST API client
│   │   └── types/               # Frontend domain TypeScript types
│   └── .env.example
└── package.json                 # Convenience root scripts
```

## Prerequisites

- **Node.js** 20+ (tested on Node 24)
- **npm** 10+

## Getting Started

### 1. Environment Variables

Copy the example environment file to configure the backend API URL (`NEXT_PUBLIC_API_URL`, defaults to `http://localhost:4000/api`):

```bash
cp frontend/.env.example frontend/.env.local
```

### 2. Install Dependencies

```bash
npm --prefix frontend install
```

### 3. Run in Development

Start the Next.js frontend (defaults to `http://localhost:3000`):

```bash
npm run dev
```

## Expected Backend API Contract

The frontend fetches data from `NEXT_PUBLIC_API_URL` (default: `http://localhost:4000/api`) and currently expects the following endpoints:

| Method | Endpoint | Description |
| --- | --- | --- |
| `GET` | `/api/manhwa` | List Manhwa catalog |
| `GET` | `/api/manhwa/:slug` | Get Manhwa details and chapter list by slug |

## Verification Commands

```bash
# Build frontend
npm run build

# Lint frontend
npm run lint
```

## Contributing

Please use the provided GitHub templates when opening an [issue](.github/ISSUE_TEMPLATE) or submitting a [pull request](.github/PULL_REQUEST_TEMPLATE.md).
