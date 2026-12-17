# Rewards Admin · Design Architecture

This is the source of truth for how the admin panel looks and behaves. Read it before
designing or building any screen, component or visual change. If a change needs
something this document does not cover, add it here first, then build it.

The visual language is the "Gym Rewards and Retention Admin" canvas
(https://claude.ai/code/artifact/fedd566f-dbc3-4546-973e-8f680d968d76): warm paper,
a charcoal sidebar with a lime brand tile, Bricolage Grotesque headings, white cards
with soft borders, black primary buttons, pastel status chips. The product framing is
retention: the admin's first job is to show **who is likely to lapse and why**, then
make it one click to act.

- Product: multi-tenant rewards SaaS admin (gyms first, then salons, cafés, retail).
- Users: Owner, Admin, Manager, Staff. Owners live in Overview and Points. Staff live
  in Rewards approving redemptions at the desk. Design for both.
- Stack: Angular 22 standalone components, Angular Material 3 (behaviour only), SCSS.
- Themes: **light is the default** (it is the canvas), dark is fully supported, system
  preference is a third option. Flip the default by swapping which theme file binds to
  bare `:root` and the fallback in `index.html` and `ThemeService`.
- Palette: paper, ink, lime, plus semantic red / amber / gold / green / blue tints.

Section 12 is the checklist to run through on every change.

---

## 1. Design principles

1. **Who needs attention, first.** Every list is ranked by what matters (risk, points,
   waiting time), and every row says why it is there in plain words.
2. **Points are money.** Amounts are exact, signed where relevant, never rounded.
3. **One black button per region.** The primary action is the black button. Everything
   else is a white bordered button or a plain text button. Lime is the brand accent and
   is used for the brand tile, selected states and the occasional "publish" action.
4. **Explain the number.** Risk scores list their factors. KPIs carry a delta and a
   comparison period. Charts have labels.
5. **Calm density.** 13.5px body, 12px rows, white cards on paper with 14px corners.
   Whitespace between cards, not inside them.
6. **Nothing is deleted.** The domain is append-only. Copy uses archive, freeze,
   pause, cancel and refund. The word delete does not appear.
7. **Light and dark both ship.** Every token has a value in both themes.

---

## 2. Theme architecture

### 2.1 Mechanism

- The active theme is stamped on the root element as `data-theme="light"` or
  `data-theme="dark"`. `color-scheme` is set to match.
- `ThemeService` (`src/app/core/theme/`) owns `'light' | 'dark' | 'system'`. Default
  `'light'`. Persists in `localStorage` under `rewards-admin.theme`.
- An inline script in `index.html` stamps the theme before first paint.
- The toggle lives in the header next to the bell and cycles light → dark → system.

### 2.2 Token layers

| Layer               | What                                                      | Where                                              |
| ------------------- | --------------------------------------------------------- | -------------------------------------------------- |
| 1. Primitives       | Raw colours, font stacks, radii, sizes                    | `src/styles/_primitives.scss`                      |
| 2. Theme tokens     | Semantic `--ra-*` names, one block per theme              | `src/styles/_theme-light.scss`, `_theme-dark.scss` |
| 3. Component styles | Shared classes and `ra-` components that use only layer 2 | `src/styles/_components.scss`, `src/app/shared/ui` |

Rules:

- A token is defined in **both** theme files or in neither. `npm run tokens:check`
  fails otherwise.
- Components never reference a hex value or a primitive. Only `--ra-*`.
- `@media (prefers-color-scheme)` is not used in component styles.

Token families (see the theme files for values):

| Family       | Tokens                                                                                                                                                               |
| ------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Surfaces     | `--ra-bg-app` (paper), `--ra-bg-surface` (card), `--ra-bg-elevated`, `--ra-bg-muted`, `--ra-bg-soft`, `--ra-bg-hover`, `--ra-bg-selected`, `--ra-bg-panel` (sidebar) |
| Borders      | `--ra-border-subtle` (cards), `--ra-border-default` (inputs, buttons), `--ra-border-strong` (focus, selected)                                                        |
| Text         | `--ra-text-primary`, `--ra-text-secondary`, `--ra-text-tertiary`, `--ra-text-disabled`, `--ra-text-inverse`, `--ra-text-link`                                        |
| Act          | `--ra-act`, `--ra-act-hover`, `--ra-on-act` (the black button; inverts to light on dark)                                                                             |
| Brand        | `--ra-lime`, `--ra-on-lime`, `--ra-lime-tint`, `--ra-orange` (reserved)                                                                                              |
| Semantic     | `--ra-danger`, `--ra-warning`, `--ra-gold`, `--ra-success`, `--ra-success-mid`, `--ra-success-soft`, `--ra-info`, each with `-tint`                                  |
| Pastels      | `--ra-pastel-1` … `-6`, `--ra-on-pastel` (avatars and reward tiles, picked by name hash)                                                                             |
| Sidebar ink  | `--ra-nav-text`, `--ra-nav-text-strong`, `--ra-nav-label`, `--ra-nav-muted`, `--ra-nav-active-bg`, `--ra-nav-box-bg`, `--ra-nav-border`                              |
| Focus, depth | `--ra-focus`, `--ra-focus-ring`, `--ra-shadow-card`, `--ra-shadow-popover`                                                                                           |

### 2.3 Angular Material integration

Material is kept for behaviour (overlays, dialogs, menus) and restyled in
`src/styles/_material.scss` by pointing `--mat-sys-*` at the `--ra-*` tokens. No
Material component is used for layout or as a visible control in the current screens.

---

## 3. Colour

### 3.1 Jobs

| Colour          | Job                                                                                          | Never                                             |
| --------------- | -------------------------------------------------------------------------------------------- | ------------------------------------------------- |
| Paper `#F6F5F1` | Page background. Cards are white on top of it.                                               | As a card background.                             |
| Ink `#17181C`   | Text, the sidebar, the primary button.                                                       | Large fills other than the sidebar.               |
| Lime `#C9F24F`  | Brand tile, selected template / row tint, the "Publish" button.                              | Text, status, more than one lime button per page. |
| Red `#D2453E`   | High risk, cancelled, destructive text, the notification dot.                                | Button fills except destructive hover.            |
| Amber `#C97F08` | Medium risk, requested, low stock, expiring.                                                 | Body text.                                        |
| Gold `#8A5A00`  | Points cost chips, VIP program chips, earning rule tiles.                                    | Status.                                           |
| Green `#2B8A57` | Low risk, active, fulfilled, positive deltas, the bar charts (`--ra-success-mid` / `-soft`). | Brand.                                            |
| Blue `#2F5FD0`  | Links, info banners, adjustment rows, redemption timeline dots.                              | Buttons.                                          |

Buttons: primary is ink with white text (inverts on dark), secondary is white with a
`--ra-border-default` border, ghost is text only, lime is the brand accent,
destructive is white with red text that fills red on hover.

### 3.2 Status → tone

| Domain value                                   | Pill / chip                           |
| ---------------------------------------------- | ------------------------------------- |
| High risk, Frozen, Suspended                   | red text on red tint                  |
| Medium risk, Requested, Draft, Pending         | amber text on amber tint              |
| Low risk, Active, Fulfilled, Enabled           | green text on green tint              |
| Inactive, Archived, Cancelled, Disabled, Ended | secondary text on soft paper          |
| Live / online                                  | ink text on lime tint with a lime dot |

Pills (`ra-pill`) are 999px with a 7px leading dot and 700 weight. Chips (`.ra-chip`)
are 6px radius, no dot, 600 weight, and carry reasons and labels ("No visit in 24 days",
"300 pts", "VIP Club").

### 3.3 Dark theme

Same structure, charcoal paper (`#121316`), cards `#1B1D21`, the sidebar goes darker
still, tints become translucent and the primary button inverts to light ink. The
lime stays the same value. Contrast is checked per pairing in both themes.

---

## 4. Typography

| Role                       | Family                                     | Token               |
| -------------------------- | ------------------------------------------ | ------------------- |
| Headings, headline numbers | Bricolage Grotesque (opsz 12..96, 500–700) | `--ra-font-display` |
| Body, controls, tables     | Manrope 500–800                            | `--ra-font-ui`      |
| Codes and ids only         | IBM Plex Mono 400–500                      | `--ra-font-mono`    |

| Class             | Size / weight                 | Use                                       |
| ----------------- | ----------------------------- | ----------------------------------------- |
| `.ra-h1`          | 26 / 600 display, -0.02em     | Page title                                |
| `.ra-display`     | 32 / 600 display              | KPI numbers                               |
| `.ra-display-sm`  | 24 / 700 display              | Risk gauge number                         |
| `.ra-h2`          | 16 / 600 display              | Card titles                               |
| `.ra-num`         | 15 / 600 display              | Inline numbers (rule points, rank)        |
| `.ra-body`        | 13.5 / 500                    | Default                                   |
| `.ra-body-strong` | 13.5 / 700                    | Names, primary cell text                  |
| `.ra-small`       | 12 / 500                      | Helper text, metadata under a name        |
| `.ra-caption`     | 11.5 / 700, 0.05em, uppercase | Table headers, the sidebar Location label |
| `.ra-mono`        | 12.5 / 500 mono               | Codes, ids                                |

---

## 5. Spacing, radius, borders

- Spacing scale: 4, 8, 12, 16, 20, 24, 32. Page padding 24px 28px, gap between page
  sections 20px, gap between KPI cards 16px, card body padding 18px 20px.
- Radius: 14px cards, 10px buttons and inputs, 8px filter tabs and small icon
  buttons, 6px chips, 999px pills and avatars.
- Cards: white, 1px `--ra-border-subtle`, no shadow. Inputs and secondary buttons use
  the stronger `--ra-border-default`.
- No glows, no gradients. Depth is paper → card → popover only.

---

## 6. Components (`src/app/shared/ui`, prefix `ra-`)

| Component / class     | What                                                                                                                              |
| --------------------- | --------------------------------------------------------------------------------------------------------------------------------- |
| `raButton` directive  | `variant`: primary, secondary, ghost, lime, destructive. `size`: md (38px), sm (32px), icon (38px square), icon-sm (32px square). |
| `.ra-filter-tabs`     | Row of tabs, active one is ink with a count badge ("All 38 · High 12").                                                           |
| `.ra-tabs`            | Card tabs, text only, active one underlined in ink ("Leaderboard · Ledger").                                                      |
| `.ra-toggle`          | 34×20 switch, ink when on. Used for rules and rewards on/off.                                                                     |
| `ra-kpi`              | Label, 32px number, delta line with trend icon and comparison text.                                                               |
| `ra-pill`, `.ra-chip` | See 3.2.                                                                                                                          |
| `ra-avatar`           | Initials on a pastel disc; pastel chosen by name hash so it is stable.                                                            |
| `.ra-icon-tile`       | 38px (sm 34, lg 44) rounded tile with a tinted background for list rows and reward cards.                                         |
| `ra-risk-table`       | The "Members likely to lapse" table with its filter tabs. Shared by Overview and At-risk members.                                 |
| `.ra-columns`         | Weekly column chart (soft green history, solid green current week, value on top).                                                 |
| `.ra-bar`             | 6px progress bar; `--thick` is the 14px "most redeemed" bar.                                                                      |
| `ra-empty`            | Tile icon, title, one sentence, optional action.                                                                                  |
| `.ra-banner`          | Inline error (red), info (blue), success (green).                                                                                 |
| `ra-confirm-host`     | 440px dialog: outcome in the title, what changes and what does not in the body, Cancel + verb.                                    |
| `ra-toaster`          | Bottom-left ink toast, 4s, red for errors.                                                                                        |
| `ra-code`             | Mono, copy on click.                                                                                                              |

Tables: header row in `.ra-caption` tertiary, 12px cell padding, 13.5px cells, rows
separated by `--ra-border-subtle`, clickable rows highlight on hover, actions are
white bordered buttons at the right end.

---

## 7. Layout and page anatomy

```
┌───────────┬──────────────────────────────────────────────────────────┐
│ Sidebar   │ Header 64px: breadcrumb (Org › Page) · search · theme ·  │
│ 232px     │             bell with red dot when approvals wait        │
│ charcoal  ├──────────────────────────────────────────────────────────┤
│ brand     │ h1 + one-line purpose                 [secondary][primary]│
│ Location  │ KPI row (4)                                              │
│ nav       │ main card (filter tabs + table or grid) │ side 340/360px │
│ user      │                                                          │
└───────────┴──────────────────────────────────────────────────────────┘
```

- Sidebar: brand tile + organisation name, the Location box (a select in disguise),
  seven nav items (Overview, At-risk members, Members, Points, Rewards, Offers,
  Settings) with count badges for high-risk members and waiting approvals, the
  signed-in user at the bottom. Collapses to a drawer below 900px.
- Every page has one `h1`, a one-sentence purpose, at most two page actions.
- Two-column pages use `.ra-split` (side column 360px) or `.ra-split--sm` (340px).
  Member detail is three columns: 300px facts, fluid activity, 360px actions.

---

## 8. Domain display rules

| Thing          | Rule                                                                                                                                                    |
| -------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Points         | Integer with thousands separator; "pts" in tertiary after it. Points cost is a gold chip ("300 pts").                                                   |
| Signed amounts | Ledger rows are signed, green when positive, red when negative.                                                                                         |
| Dates          | Tenant timezone, never the browser's. Relative in tables ("6 days ago"), absolute on hover.                                                             |
| Risk           | Score 0–100 from explainable factors (see `core/insights/risk.ts`). High ≥ 60, Medium ≥ 30, else Low. Factors are shown as chips and in the gauge card. |
| Names          | 700 weight, with email · home location in `.ra-small` tertiary underneath.                                                                              |
| Programs       | Chips; VIP Club is gold, everything else neutral.                                                                                                       |
| Missing values | Em dash, tertiary. Never blank, never "null".                                                                                                           |
| Roles          | Plain text (Owner, Admin, Manager, Staff).                                                                                                              |

---

## 9. Interaction

- Irreversible actions (freeze, mark inactive, archive, reverse, cancel and refund)
  always confirm. Reversible ones (award points, approve, switch a rule) toast.
- Role gating is visible: disabled controls carry a short explanation of the role
  needed.
- Buttons for unbuilt flows (Send offer, Message, Add rule, New reward, Import CSV,
  Add member) are present but disabled with a title saying they are next.
- Motion: 150ms hover, 200ms drawer. No entrance animations.

---

## 10. Accessibility

- Text contrast ≥ 4.5:1 in both themes; chips and pills are checked per tint.
- Colour is never the only signal: pills carry text, ledger amounts carry a sign.
- Visible focus ring on every control; icon buttons have `aria-label`; switches use
  `role="switch"` with `aria-checked`; tables have `aria-label`.

---

## 11. Screen inventory

| Screen          | Route          | Built | Pattern                                                                                                           |
| --------------- | -------------- | ----- | ----------------------------------------------------------------------------------------------------------------- |
| Sign in         | `/login`       | yes   | Charcoal brand panel + persona list (dev tokens until Stack Auth).                                                |
| Overview        | `/`            | yes   | KPIs · Members likely to lapse (top 6) · Visits per week · Most redeemed · desk alert.                            |
| At-risk members | `/at-risk`     | yes   | Full ranked risk table with filter tabs and a search box.                                                         |
| Members         | `/members`     | yes   | Status tabs, search, table with programs, balance, status, last visit, joined.                                    |
| Member detail   | `/members/:id` | yes   | Risk gauge + factors + 12-week bars · Points & membership · Activity timeline or ledger · Award points · Account. |
| Points          | `/points`      | yes   | KPIs · Leaderboard (this month / all time) · Earning rules with on/off switches · Programs.                       |
| Rewards         | `/rewards`     | yes   | Active/Draft/Archived tabs · reward grid with on/off switches · Needs your approval · Most redeemed.              |
| Offers          | `/offers`      | no    | Send offer flow from the canvas (templates, discount, channels). Needs an offers API.                             |
| Settings        | `/settings`    | no    | Organisation, locations & staff, integrations, jobs.                                                              |

---

## 12. Change checklist

- [ ] Every colour is a `--ra-*` token. No hex in components.
- [ ] Checked in light **and** dark. Screenshots of both attached.
- [ ] One black primary button per region; lime only for brand or publish.
- [ ] Reasons are visible: risk factors, deltas, comparison periods.
- [ ] Points formatted per section 8; dates in tenant timezone.
- [ ] One `h1` and a purpose line; at most two page actions.
- [ ] Uses `ra-` components and the shared classes; no restyling from feature SCSS.
- [ ] Empty, loading and error states designed.
- [ ] Irreversible actions confirm; copy avoids the word delete.
- [ ] Focus visible; icon buttons labelled; switches are `role="switch"`.
- [ ] Works at 1280px (three columns collapse to two) and 900px (sidebar drawer).

---

## 13. Implementation map

```
src/
  index.html                       pre-paint theme stamp, font links
  styles.scss                      imports the layers below
  styles/                          _primitives, _theme-light, _theme-dark, _reset,
                                   _typography, _components, _material
  app/
    core/api/                      models.ts, rewards-api.ts
    core/auth/                     session, interceptor, guards
    core/format/format.ts          pipes, labels, names, pastel index, day maths
    core/insights/risk.ts          risk scoring, visits per week, streaks
    core/insights/overview.service.ts  shared organisation snapshot
    core/theme/                    ThemeService + toggle
    shared/ui/                     ra-* components, risk table
    features/                      login, shell, overview, at-risk, members, points,
                                   rewards, coming-soon
scripts/tokens-check.mjs           theme token parity check
```

---

## 14. Decision log

| Date       | Decision                                                                      | Why                                                                                                        |
| ---------- | ----------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------- |
| 2026-09-08 | Adopted the "Gym Rewards and Retention Admin" canvas as the visual language   | The first pass (green sidebar) and the black/neon pass both read as generic; the user chose this canvas.   |
| 2026-09-08 | Light is the default theme; dark is kept and matched                          | The canvas is light; the earlier dark-first decision is reversed to follow the chosen screens.             |
| 2026-09-08 | Retention framing: Overview and At-risk members lead with lapse risk          | Follows the canvas flow: surface who is likely to lapse and why, then act on one member in place.          |
| 2026-09-08 | Risk score is additive from visible factors computed in the client            | The API has no risk endpoint yet; the factors use only data it already returns, and every factor is shown. |
| 2026-09-08 | Black primary button, lime as brand accent, orange reserved                   | Matches the canvas; orange stays a token for a future accent.                                              |
| 2026-09-08 | Bricolage Grotesque + Manrope replace earlier font choices                    | Canvas typography.                                                                                         |
| 2026-09-08 | Programs and earning rules live on the Points page; the desk queue on Rewards | Mirrors the canvas's four screens; separate Programs / Staff desk pages are not needed yet.                |
| 2026-09-08 | Development sign-in page lists seeded personas                                | Stack Auth is not configured yet; only `SessionService.signInDev` changes later.                           |
