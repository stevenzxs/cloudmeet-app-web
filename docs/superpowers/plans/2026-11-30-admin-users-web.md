# Web Administrator User Management Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Add a focused `/admin/users` interface for account administration using the existing API.

**Architecture:** Add a typed admin API wrapper over the shared cookie/CSRF-aware request client, extend the router guard for ADMIN UX gating, and implement the list, filters, pagination, create flow, and confirmed status actions in one Vue view. The server remains authoritative for every operation.

**Tech Stack:** Vue 3, TypeScript, Vue Router, Node regression tests, existing Axios request wrapper.

**Spec:** `docs/superpowers/specs/2026-11-30-admin-users-web-design.md`

## Global Constraints
- Do not modify Jitsi origin configuration.
- Do not persist temporary passwords or other credentials.
- Do not treat client-side ADMIN checks as authorization; the API remains authoritative.
- Do not change the existing API DTO or endpoint contract.
- Do not deploy, publish, merge, or alter production configuration.

## Review Focus
- Missing/expired session while opening `/admin/users` must refresh identity and redirect rather than render protected data.
- A non-ADMIN profile must not remain on the admin route; API 401/403/errors must not optimistically mutate rows.
- Temporary password must be shown only after successful creation and cleared when the result is dismissed or the view is left.
- Empty results, last page after mutation, and failed pagination/filter requests must not leave stale rows presented as current.
- Duplicate display names remain valid; uniqueness applies only to account names.

---

### Task 1: Admin API, route guard, and user management page

**Files:**
- Create: `src/api/adminUsersApi.ts`
- Create: `src/views/AdminUsersView.vue`
- Modify: `src/router/guards.ts`, `src/router/index.ts`
- Test: `tests/admin-users.test.mjs`

**Interfaces:**
- Consumes: `authProfile`, `authActions.refreshCurrentUser()`, and `get/post` from existing modules.
- Produces: `adminUsersApi.listUsers({status, q, page, size})`, `createUser(input)`, `approveUser(id)`, `rejectUser(id)`, `disableUser(id)`, `enableUser(id)`; `/admin/users` route guarded by `requiresAdmin`.
- API DTO fields: user `id/account/englishName/chineseName/status/role/createdAt/mustChangePassword/temporaryPassword`; page `users/total/page/size`; create request `account/englishName/chineseName`.

- [ ] **Step 1: Write failing tests** for exact API paths/parameters and CSRF-backed mutation usage; ADMIN route guard; status actions and confirmation; one-time temporary password; and errors not optimistically mutating status.
- [ ] **Step 2: Run `node --test tests/admin-users.test.mjs`**; expected: fail because admin API/view/route are absent.
- [ ] **Step 3: Implement the typed API wrapper and ADMIN route guard** using current shared modules and exact backend endpoints.
- [ ] **Step 4: Implement the accessible single-page list, filtering, pagination, create form, confirmation actions, and one-time password result.** Refresh server data after successful mutations; surface failures without changing status locally.
- [ ] **Step 5: Run `node --test tests/admin-users.test.mjs`**, then full `npm run verify`; expected: focused tests and all regression/build/WebView checks pass.
