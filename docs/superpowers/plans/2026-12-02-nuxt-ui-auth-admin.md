# Nuxt UI Login and Admin Users Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Integrate actual Nuxt UI and Tailwind in the Vue/Vite app and redesign `/login` and `/admin/users` while leaving existing pages such as `/cm/desktop` unchanged.

**Architecture:** Keep Vue 3, Vite and Vue Router. Add the official Nuxt UI Vue/Vite plugin and stylesheet integration, then apply Nuxt UI components and Tailwind utilities only in the two target views. Inspect and contain any global CSS reset effects so legacy routes retain their current appearance and behavior.

**Tech Stack:** Vue 3, Vite, Vue Router, TypeScript, `@nuxt/ui`, Tailwind CSS, Node regression tests.

**Spec:** `docs/superpowers/specs/2026-12-02-nuxt-ui-auth-admin-design.md`

## Global Constraints

- Do not migrate Vue Router, Vite, or the application shell to Nuxt.
- Do not alter existing pages outside `/login` and `/admin/users`, especially `/cm/desktop`.
- Preserve existing auth, redirect, account-management, and API behavior.
- Keep `.env` `VITE_JITSI_SERVER` at `https://118.193.36.35:8443`; do not override it.
- Do not publish or deploy.

## Review Focus

- Nuxt UI/Tailwind global preflight could affect legacy DOM: verify styles are isolated or neutralized for `/cm/desktop`.
- Explicit login `redirect` and default `/desktop` redirect could regress: pin both in auth-flow tests.
- Admin actions could be lost while changing markup: test create, status actions, password reset, search/filter, and pagination.
- Narrow screens could clip admin controls/table: verify responsive layout at mobile and desktop widths.
- Vue/Vite plugin and component auto-registration could fail type/build: run `vue-tsc` build and component-focused checks.

---

### Task 1: Integrate Nuxt UI and Tailwind with legacy-style isolation

**Files:**
- Modify: `package.json` and `package-lock.json` — add official Nuxt UI and Tailwind dependencies.
- Modify: `vite.config.ts` — register `@nuxt/ui/vite` while preserving existing base, aliases, server proxy and build target.
- Create or modify: `src/style.css` (or a narrowly scoped imported stylesheet) — add documented Nuxt UI/Tailwind imports and isolate reset/theme effects from legacy routes.
- Modify: `src/main.ts` only if required to load the shared integration stylesheet.
- Test: add or extend an integration regression test under `tests/` to assert legacy routes/styles are not opted into the new page styling globally.

**Interfaces:**
- Produces: Nuxt UI plugin, Tailwind utilities and component styles available to Vue views; legacy page styling remains unchanged.

- [ ] **Step 1: Inspect the installed Nuxt UI Vue/Vite integration and stylesheet behavior**

Read the installed/documented plugin configuration and identify whether its stylesheet includes global preflight/reset. Keep this task limited to app configuration and scoped styling; do not alter target page behavior yet.

- [ ] **Step 2: Add dependencies and configure the official Vite plugin**

Install compatible `@nuxt/ui` and `tailwindcss` packages. Register `ui()` alongside `vue()` in `vite.config.ts`, preserving all current Vite settings.

- [ ] **Step 3: Integrate styles with legacy-route protection**

Add required CSS imports. Ensure global reset/theme rules do not unintentionally change existing views; prefer opt-in styling for the two target views over broad changes to `App.vue` or legacy page CSS.

- [ ] **Step 4: Verify integration build and legacy guard**

Run: `npm run build`
Expected: Vue type-check and Vite production build pass; current legacy views and router files remain untouched.

### Task 2: Redesign `/login` with Nuxt UI

**Files:**
- Modify: `src/views/LoginView.vue` — use actual Nuxt UI components and Tailwind utilities while preserving behavior.
- Test: `tests/auth-flow.test.mjs` — assert component markup retains login form semantics, pending/error states, explicit redirect and default `/desktop` redirect.

**Interfaces:**
- Consumes: Nuxt UI plugin and styles from Task 1.
- Preserves: current `auth.login`, trimmed username, password visibility, busy guard, error feedback and router replacement.

- [ ] **Step 1: Add/adjust regression assertions for login interactions and redirects**

Assert that login continues to submit through the existing auth flow, displays errors and busy state, uses explicit string `redirect` when supplied, and falls back to `/desktop` otherwise.

- [ ] **Step 2: Run focused auth regression to establish the expected failure/safety baseline**

Run: `node --test tests/auth-flow.test.mjs`
Expected: assertions describe existing behavior and pass before visual markup changes; if new semantics are intentionally introduced by the markup, confirm the test catches the missing structure.

- [ ] **Step 3: Implement the login page using Nuxt UI components**

Use accessible Nuxt UI form controls, button and alert/status components with Tailwind layout utilities. Keep all existing submit logic and redirect values unchanged.

- [ ] **Step 4: Run login regression tests**

Run: `node --test tests/auth-flow.test.mjs`
Expected: all auth-flow tests pass.

### Task 3: Redesign `/admin/users` with Nuxt UI

**Files:**
- Modify: `src/views/AdminUsersView.vue` — replace visual primitives with Nuxt UI components and Tailwind layout, retaining current script logic and dialog flows.
- Test: existing admin-user tests under `tests/` (identify exact filenames during implementation); add assertions only where existing coverage misses user-visible behavior.

**Interfaces:**
- Consumes: Nuxt UI plugin and styles from Task 1.
- Preserves: `adminUsersApi`, current reactive state, confirm/password dialogs, user actions, pagination and route guard.

- [ ] **Step 1: Locate admin-user regression coverage and map each current action to its UI control**

Find relevant tests and map list loading, search, status filter, paging, creation, approve/reject, enable/disable and password update before altering the template.

- [ ] **Step 2: Add missing regression checks for existing admin behavior**

Ensure tests cover the behaviors identified above without changing API contracts or authorization behavior.

- [ ] **Step 3: Implement the admin layout with Nuxt UI components**

Use Nuxt UI inputs/selects/buttons/alerts/table or equivalent supported components. Retain the existing APIs and state transitions. Make search/filter/create controls and the users list responsive; avoid edits to shared shell or other views.

- [ ] **Step 4: Run focused admin-user regression tests**

Run the exact admin-user test files identified in Step 1.
Expected: all focused tests pass and all existing user actions remain reachable.

### Task 4: Full verification and scope review

**Files:**
- Review only: `src/views/LoginView.vue`, `src/views/AdminUsersView.vue`, Vite/style/dependency integration, tests and this plan.

- [ ] **Step 1: Run complete regression suite**

Run: `npm test`
Expected: all discovered regression tests pass.

- [ ] **Step 2: Run production build and WebView syntax check**

Run: `npm run build`
Run: `npm run check:webview-syntax`
Expected: both commands pass; no `.env` override or deployment is performed.

- [ ] **Step 3: Review route and style isolation**

Check the final diff for unintended edits to legacy pages, `App.vue`, router behavior, or runtime configuration. If browser verification is available, compare `/cm/desktop` before/after and check both target routes at mobile and desktop widths.

- [ ] **Step 4: Report verification and any remaining browser-only checks**

Summarize changed files, passing commands and any visual checks not available. Do not claim `/cm/desktop` is visually identical without browser evidence.
