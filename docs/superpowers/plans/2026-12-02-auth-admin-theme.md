# Login and Admin Theme Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Make `/login` and `/admin/users` follow the persisted global light/dark theme and CloudMeet styling.

**Architecture:** Keep the existing global theme initialization, storage key, and `data-theme` root attribute. Replace hard-coded light-only page colors with semantic shared theme variables and page-scoped styles; do not add controls or alter page behavior.

**Tech Stack:** Vue 3 SFC, TypeScript, CSS variables, Node regression tests, Vite build.

**Spec:** `docs/superpowers/specs/2026-12-02-auth-admin-theme-design.md`

## Global Constraints

- Reuse `cloudmeet-theme`, `data-theme`, and existing root theme variables.
- Login and admin pages follow the persisted global theme; no route-specific override.
- Keep page composition, responsive behavior, authentication, administration, and access control unchanged.
- Do not change meeting-page forced-light behavior or Electron/native theme handling.

## Review Focus

- First render with stored light theme: both routes must not flash the dark palette.
- First render with stored dark theme: all surfaces and controls remain readable.
- Theme change while either route is mounted: its page-specific CSS must react through the root attribute.
- Narrow viewport: admin filter/form/table wrappers and login card remain usable.
- Focus, disabled, error, success, and status states: maintain visible contrast in both modes.

---

### Task 1: Theme login and admin page styles

**Files:**
- Modify: `src/views/LoginView.vue` scoped styles.
- Modify: `src/views/AdminUsersView.vue` scoped styles.
- Modify: `src/style.css` only if a small set of semantic tokens is needed by both pages.
- Test: `tests` or existing root `*.test.mjs` regression coverage for auth/admin theme styling.

**Interfaces:**
- Consumes: global `:root` variables and `:root[data-theme='light']` from `src/style.css`; `applyTheme()` initialization in `src/main.ts`.
- Produces: both page styles respond to `data-theme="light"` and `data-theme="dark"` without page-local theme state.

- [ ] **Step 1: Add regression assertions** that login and admin styles use shared theme variables for backgrounds, surfaces, text, borders, form controls, tables, notices, and focus state, and do not retain the current hard-coded light-only palette for those roles.
- [ ] **Step 2: Run the focused regression test** with `node --test <test-file>` and confirm it fails against the current fixed-color styles.
- [ ] **Step 3: Implement the themed styles** while preserving layout and responsive rules. Use existing `--bg-*`, `--panel*`, `--line*`, `--text-*`, `--accent*`, `--danger`, and `--ok` variables where appropriate; define a small shared variable only if none fits.
- [ ] **Step 4: Run the focused test and full regression suite** with `npm test`; expected: all tests pass.
- [ ] **Step 5: Build and inspect** with `npm run build`; expected: Vue type-check and Vite build pass.
- [ ] **Step 6: Verify output** contains theme-driven CSS for both pages and `git diff --check` reports no whitespace errors.
