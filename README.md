# Rewards Admin

Admin portal for a multi-tenant SaaS rewards platform for gyms. Gym admins use this
app to manage members, reward rules, points, offers, challenges, and redemptions.

This repository is one of three that make up the platform (admin portal, member app,
and rewards API). It currently contains a production-ready **foundation** — app shell,
routing, tooling, and one example API flow — with product features still to come.

## Tech stack

- [Angular](https://angular.dev) 22 (standalone components, signals, zoneless change detection)
- [Angular Material](https://material.angular.dev) 22 (Material 3, azure/blue prebuilt theme)
- SCSS styles
- [Vitest](https://vitest.dev) unit tests via `ng test` (Angular's default unit-test builder)
- ESLint (angular-eslint) + Prettier

## Prerequisites

- Node.js `>=24.15` (or `^22.22.3` / `>=26`) — the version this repo was built with is
  pinned in `.nvmrc`; run `nvm use` to pick it up
- npm 10+

## Setup

```bash
npm install
```

## Common commands

| Command                     | What it does                                          |
| --------------------------- | ----------------------------------------------------- |
| `npm start`                 | Dev server at http://localhost:4200 (dev environment) |
| `npm run build`             | Production build into `dist/`                         |
| `npm test`                  | Unit tests (Vitest). Watch mode when run in a TTY     |
| `npm test -- --watch=false` | Unit tests, single run (use this in CI)               |
| `npm run lint`              | ESLint over `src/**/*.ts` and templates               |
| `npm run format`            | Prettier, write mode                                  |
| `npm run format:check`      | Prettier, check mode (use this in CI)                 |

Tests run with Vitest in a Node/jsdom environment — no headless Chrome required.

## Environment configuration

Angular bakes configuration into the bundle **at build time** via environment files —
there is no runtime `.env` loading:

- `src/environments/environment.ts` — production values (used by `npm run build`)
- `src/environments/environment.development.ts` — dev values (used by `npm start`)

The swap is wired through the `fileReplacements` section of `angular.json`.

| Property     | Development                 | Production                             |
| ------------ | --------------------------- | -------------------------------------- |
| `apiBaseUrl` | `http://localhost:3000/api` | placeholder — set your real API origin |

`.env.example` documents these values for deployment tooling; it is a reference only
and is not read by the app.

## Example flow

The Dashboard page (lazy-loaded standalone component) calls `HealthService`, which
GETs `${apiBaseUrl}/health` through `HttpClient` and renders the API status. If the
rewards API is not running, the dashboard shows a friendly offline card with a retry
button instead of erroring. Use this service as the reference pattern for future API
services.

## Project structure

```
src/
  app/
    app.ts / app.html / app.scss   Responsive shell: Material toolbar + sidenav
                                   (collapses to overlay mode on mobile via
                                   BreakpointObserver)
    app.config.ts                  Application providers (router, HttpClient)
    app.routes.ts                  Routes; feature pages are lazy-loaded
    core/
      services/health.service.ts  Example API service (GET /health)
    features/
      dashboard/                   Dashboard page + API status card
      placeholder/                 Temporary page for unbuilt areas
                                   (Members, Rewards, Redemptions)
  environments/                    Build-time configuration (see above)
  styles.scss                      Global styles + Angular Material theme
```

## Conventions

- Standalone components only; feature pages are lazy-loaded via `loadComponent`.
- API services live in `src/app/core/services`, build URLs from
  `environment.apiBaseUrl`, and return typed observables.
- Run `npm run lint` and `npm run format:check` before committing.
