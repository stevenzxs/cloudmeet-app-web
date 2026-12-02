# Login and Admin Theme Design

## Intent
Make `/login` and `/admin/users` follow the persisted global light/dark theme selected from `/desktop`, with consistent CloudMeet page styling in both modes.

## Goals
- Apply the stored theme before the Vue app renders, using the existing `main.ts` and `theme.ts` behavior.
- Make login and user administration backgrounds, surfaces, text, controls, tables, notices, and focus states use shared theme tokens.
- Keep the existing layout, authentication behavior, admin workflows, and access control unchanged.

## Non-goals
- No additional theme toggle on login or admin pages.
- No changes to meeting-page forced-light behavior or Electron/native theme handling.
- No route, API, or server changes.

## Approaches
- **Recommended — shared tokens plus page-scoped styling:** keep the existing global theme initialization and convert the two pages' hard-coded light-only colors into shared CSS variables, with small page-specific refinements. This preserves the design while making both themes consistent.
- Duplicate light/dark selectors in each page: quick initially, but duplicates token values and risks drift.
- Add theme toggles to each page: unnecessary, since `/desktop` already provides a persisted global setting and toggles should affect the whole app.

## Constraints and decisions
- Reuse `cloudmeet-theme`, `data-theme`, and existing `:root` variables in `src/style.css` / `src/utils/theme.ts`.
- Login and admin pages follow the persisted global theme; no route-specific theme override.
- Keep the existing page composition and responsive behavior; only adapt visual styling.

## Acceptance
- Light and dark modes are readable and visually coherent on both routes.
- Switching theme in the desktop page and opening either route reflects the same persisted choice.
- Existing functional and route tests pass; production build succeeds.
