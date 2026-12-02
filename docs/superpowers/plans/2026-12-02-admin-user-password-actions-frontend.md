# Admin User Password Actions Frontend Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Improve `/admin/users` with one-time credential dialogs, password management actions, custom status confirmations, and add confirmed desktop logout.

**Architecture:** Keep the admin screen in the existing Vue view and API module, reusing existing request/CSRF utilities and dialogs/styles. Add a small reusable modal only if existing `ConfirmDialog` is not sufficient for credential and form content. Desktop logout reuses the existing auth store and `/auth/logout` API.

**Tech Stack:** Vue 3, TypeScript, Vue Router, Node regression tests, Vite.

**Spec:** `jitsi-meet-web/docs/superpowers/specs/2026-12-02-admin-user-password-actions-design.md`

## Global Constraints
- Minimum password length is 8 characters; maximum remains 72 UTF-8 bytes (validate on server and reasonable frontend feedback).
- Reset returns a generated temporary password only on the immediate successful response; clear it from component state when dismissed.
- Password reset/set does not revoke existing sessions and does not require next-login password change.
- Use accessible icon buttons with visible tooltip text/accessible labels; no browser-native `window.confirm` for the requested actions.
- Desktop shell uses the existing `/auth/logout` API and store; confirmation cancellation leaves the session unchanged.
- Preserve `VITE_JITSI_SERVER` configuration and validate deployed page/iframe origins if a release is later requested.

## Review Focus
- Repeated create/reset failures or stale responses never expose a credential: tests assert values are only set on successful response and cleared on dismiss/unmount.
- Set-password inputs under 8 characters or above the existing limit are blocked with clear feedback; backend remains authoritative.
- A failed logout does not navigate away as if logout succeeded; auth store cleanup behavior is visible and user receives feedback.
- Keyboard users can open, cancel, and confirm dialogs; focus and accessible labels are present.
- Desktop logout icon appears below service indicator only in desktop shell; no change to meeting session or Jitsi iframe state.

---

### Task 1: Admin API client and tests

**Files:**
- Modify: `jitsi-meet-web/src/api/adminUsersApi.ts`
- Test: `jitsi-meet-web/tests/admin-users.test.mjs`

**Interfaces:**
- Consumes: backend API from backend plan: `POST /admin/users/{id}/reset-password` returns `{ temporaryPassword: string }`; `POST /admin/users/{id}/password` accepts `{ password: string }` and returns 204.
- Produces: `adminUsersApi.resetPassword(id: string): Promise<{ temporaryPassword: string }>` and `adminUsersApi.setPassword(id: string, password: string): Promise<void>`; use CSRF headers and `repeatSubmit: false` consistently with existing mutations.

- [ ] **Step 1: Add failing API tests** asserting endpoint paths, encoded ID, payload, CSRF and repeat-submit config.
- [ ] **Step 2: Run** `node --test tests/admin-users.test.mjs`; confirm failure for missing methods.
- [ ] **Step 3: Implement** API methods using existing `postCsrfHeaders` and `mutationConfig`.
- [ ] **Step 4: Run** `node --test tests/admin-users.test.mjs`; expect PASS.

### Task 2: Admin users interaction and modal UI

**Files:**
- Modify: `jitsi-meet-web/src/views/AdminUsersView.vue`
- Modify/Create: `jitsi-meet-web/src/components/ConfirmDialog.vue` only if extension is needed
- Test: `jitsi-meet-web/tests/admin-users.test.mjs`

**Interfaces:**
- Consumes: Task 1 API methods.
- Produces: accessible dialog state for create/reset credential display, administrator set-password form, and enable/disable confirmation; icon actions with tooltips.

- [ ] **Step 1: Add failing view tests** for create password dialog and one-time warning, reset/set-password buttons, clearing credential on dialog dismissal/unmount, 8-character frontend rule, and in-app enable/disable confirmation without `window.confirm`.
- [ ] **Step 2: Run** `node --test tests/admin-users.test.mjs`; expect failures for new interactions.
- [ ] **Step 3: Implement** dialogs and icon/tooltip actions; retain current list refresh and error handling after mutations. Create/reset credentials are held only in ephemeral component state and cleared on dismiss.
- [ ] **Step 4: Run** `node --test tests/admin-users.test.mjs`; expect PASS.
- [ ] **Step 5: Run** `npm run build` from `jitsi-meet-web`; expect vue-tsc and Vite build success.

### Task 3: Desktop logout control

**Files:**
- Modify: `jitsi-meet-web/src/views/DesktopHomeView.vue`
- Test: add/extend desktop-specific regression test under `jitsi-meet-web/tests/`

**Interfaces:**
- Consumes: existing `useAuthStore().logout()` and router login route; existing `ConfirmDialog` component.
- Produces: logout icon button below the service-online icon, opening an in-app confirmation; confirmation calls auth logout and navigates to login only on successful completion, with errors shown in the desktop page.

- [ ] **Step 1: Add failing test** asserting icon placement, dialog confirmation/cancel behavior, API/store call only after confirm, and successful navigation to login.
- [ ] **Step 2: Run focused test** with `node --test tests/<desktop-test-file>.mjs`; expect it to fail before implementation.
- [ ] **Step 3: Implement** the desktop logout action using existing store/API and dialog conventions. Cancel must make no API call; failure must not navigate as a successful logout.
- [ ] **Step 4: Run focused test**; expect PASS.
- [ ] **Step 5: Run full frontend verification** with `npm run verify`; expect regression tests, build, and webview syntax checks to pass.
