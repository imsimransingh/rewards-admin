# Rewards Admin

Admin portal for a multi-tenant SaaS rewards platform for gyms. Gym admins use this
app to manage members, reward rules, points, offers, challenges, and redemptions.

This repository is one of three that make up the platform (admin portal, member app,
and rewards API). The design system, theme architecture and screen patterns are in
[`docs/DESIGN.md`](docs/DESIGN.md); read it before changing anything visual.

Built so far, all against live API data: development sign-in, the shell (charcoal
sidebar with location box, header with breadcrumb, search and theme toggle), Overview
(who is at risk this week), At-risk members, Members, Member detail (risk score with
factors, points and membership, activity timeline or ledger, award points, freeze,
archive), Points (leaderboard, earning rules with on/off switches, programs) and
Rewards (catalogue with on/off switches, approvals for staff-fulfilled redemptions).
Offers and Settings route to a "not built yet" page.

## Tech stack

- [Angular](https://angular.dev) 22 (standalone components, signals, zoneless change detection)
- [Angular Material](https://material.angular.dev) 22 (Material 3), kept for behaviour and
  restyled through the `--ra-*` design tokens (see `docs/DESIGN.md` section 2.3)
- SCSS styles, light theme by default with dark and system options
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
| `npm run tokens:check`      | Fails if the dark and light theme token sets differ   |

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

## Running against the API

1. Start `rewards-api` with `AUTH_DEV_TOKENS=true` (see its README). The API enables
   CORS for every origin outside production, so any dev-server port works.
2. `npm start` here, then open http://localhost:4200/login and pick a seeded persona
   (owner, manager, front desk or platform admin). The page mints a development token
   from `POST /api/dev/token`; tokens die when the API restarts, and the admin sends you
   back to sign-in on the first 401.
3. Everything on screen is read from the API for the selected organisation. Nothing is
   sampled or mocked.

Sign-in is the only part that changes when Stack Auth is configured:
`SessionService.signInDev` is replaced and the rest of the app stays as is.

## Example flow

`RewardsApi` (`src/app/core/api/rewards-api.ts`) is the typed client for every
organisation-scoped route; feature components call it and hold state in signals.
`HealthService` remains as the smallest example of an API call and powers the API
status pill on the sign-in page.

## Project structure

```
src/
  index.html                       Pre-paint theme stamp, font links
  styles.scss                      Imports the style layers below
  styles/                          _primitives, _theme-dark, _theme-light, _reset,
                                   _typography, _components, _material
  app/
    app.ts                         Root: a router outlet
    app.config.ts                  Providers: router, HttpClient + auth interceptor,
                                   session restore on start-up, title strategy
    app.routes.ts                  /login, then the authenticated shell and its pages
    core/
      api/models.ts                API response types
      api/rewards-api.ts           Typed client for organisation-scoped routes
      auth/session.service.ts     Token, identity, selected organisation, role checks
      auth/auth.interceptor.ts    Bearer header; 401 → sign-in
      auth/auth.guard.ts          Route guards
      format/format.ts            Points, signed points, tenant dates, labels, names
      insights/risk.ts            Lapse-risk scoring, visits per week, streaks
      insights/overview.service.ts Shared organisation snapshot for the screens
      theme/                       ThemeService (light | dark | system) + toggle
      page-title.ts                TitleStrategy that also feeds the header
      services/health.service.ts  GET /health
    shared/ui/                     ra-icon, raButton, ra-pill, ra-avatar, ra-kpi,
                                   ra-empty, ra-code, ra-risk-table, toasts, confirm
    features/
      login/                       Development sign-in (personas)
      shell/                       Sidebar, header, WorkspaceService (location)
      overview/                    Who needs attention this week
      at-risk/                     Full ranked risk table
      members/                     Members list, member detail
      points/                      Leaderboard, earning rules, programs
      rewards/                     Catalogue, approvals, most redeemed
      coming-soon/                 Stand-in for screens not built yet
  environments/                    Build-time configuration (see above)
```

## Conventions

- Any visual or UI change follows `docs/DESIGN.md` (themes, palette, components,
  page anatomy). Run its change checklist in the PR.
- Standalone components only; feature pages are lazy-loaded via `loadComponent`.
- API calls go through `RewardsApi`, which scopes every path to the selected
  organisation. Add a typed method there rather than calling `HttpClient` in features.
- Components use signals for state; `effect` + `untracked` to reload on filter changes.
- Colours only through `--ra-*` tokens; shared UI lives in `src/app/shared/ui` with the
  `ra-` prefix and is never restyled from feature SCSS.
- Run `npm run lint` and `npm run format:check` before committing.
