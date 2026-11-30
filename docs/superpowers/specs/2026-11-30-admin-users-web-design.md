# Task 7 — Web administrator user management

## Intent
Give approved CloudMeet administrators a focused interface to review registered accounts and perform the account operations already supported by the API.

## Goals
- Provide `/admin/users` with status/search filters and pagination.
- Create an approved USER using the existing API contract; display the generated temporary password only in the immediate creation result, never persist it.
- Allow approve, reject, disable, and enable actions with confirmation and refresh from the server.
- Restrict the route in the UI to a current `ADMIN` profile while relying on API authorization as the security boundary.

## Non-goals / anti-goals
- No new backend endpoints or changes to the API DTO contract.
- No broader admin navigation, dashboard, or reusable component library in this task.
- Never display a temporary password again after leaving/dismissing the creation result; never treat client-side role checks as authorization.
- No production configuration, deployment, or Jitsi-origin changes.

## Approaches considered
1. **Single focused page (recommended):** one `AdminUsersView.vue` with a small API module, inline create form and status actions. Lowest scope and directly matches the current API.
2. **Admin section with shared navigation/components:** easier to grow later, but adds unrelated structure before there is a second admin workflow.

## Design
- Add `adminUsersApi.ts` using the shared request client and exact endpoints/fields from `AdminUserController` and its DTOs.
- Extend route guards with `requiresAdmin`; refresh the current profile when absent and redirect non-admins to the home route.
- Add an accessible table, query/status filters, page controls, create form, action confirmations, pending/loading/error states, and a one-time temporary-password result panel.
- After each successful mutation, reload the current server page. API failures remain visible and do not optimistically change status.

## Constraints
Preserve the existing Task 6 changes, use cookie/CSRF behavior from the shared client, do not persist credentials, and keep Jitsi origin configuration unchanged.

## Verification
Add `tests/admin-users.test.mjs` before implementation and verify it fails for the missing admin feature; then run focused tests and the full `npm run verify` command.

## Implementation calls left to builder
Use the existing Vue 3/TypeScript patterns and existing visual language. Keep the first implementation in one view unless the current component conventions make that materially harder to maintain.
