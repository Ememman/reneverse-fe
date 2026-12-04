# Contributing to Reneverse

Thanks for your interest in contributing to **Reneverse**! Follow the guide below to get started.

## Getting Started

1. Fork the repository and clone your fork.
2. Create a feature or fix branch from `main`:
   ```bash
   git checkout -b feat/your-feature-name
   ```
3. Install frontend dependencies:
   ```bash
   npm --prefix frontend install
   ```
4. Copy the environment file and set your backend API URL:
   ```bash
   cp frontend/.env.example frontend/.env.local
   ```
5. Start the dev server:
   ```bash
   npm run dev
   ```

## Code Quality Checks

Before opening a pull request, make sure linting and the production build pass with zero errors:

```bash
npm run lint
npm run build
```

## Commit & Branch Conventions

- **Branches:** `feat/<short-name>`, `fix/<short-name>`, `chore/<short-name>`, `docs/<short-name>`
- **Commits:** Use [Conventional Commits](https://www.conventionalcommits.org/) (e.g. `feat(reader): add width selector`, `fix(api): handle UUID params`).

## Submitting a Pull Request

- Keep PRs focused on a single feature or fix.
- Include screenshots or recordings for UI/UX changes.
- Reference any related issue (e.g. `Closes #12`).
