# Admin user password actions design

## Intent
Improve `/admin/users` account administration by making one-time credentials safe to deliver, adding working password actions, and replacing browser-native status confirmation prompts. The frontend change is paired with the `jitsi-meet-api` backend contract.
Also provide an explicit, confirmed logout action in the `cm/desktop` shell.

## Goals
- Show a newly created account's generated temporary password in a clear modal once, with an explicit one-time warning.
- Add icon-and-tooltip actions to reset a user's password and let an administrator set a new password.
- Replace `window.confirm` for enable/disable with an in-app confirmation dialog.
- Add a logout icon below the service-online icon in the lower-left desktop rail; confirm in-app before logging out.
- Set the minimum account password length to 8 characters while retaining the current maximum (72 UTF-8 bytes).
- Securely store password hashes and audit password actions. Existing sessions remain valid after password reset/change; the new password is used on subsequent logins.

## Non-goals / anti-goals
- Do not reveal an existing password or persist plaintext credentials.
- Do not change Jitsi origin/runtime configuration or other admin workflows beyond their confirmation presentation.
- Do not create a duplicate logout endpoint: `jitsi-meet-api` already provides `POST /auth/logout`, and the web client already wraps it.
- Do not change account password maximum length or bcrypt work factor.

## Approaches
1. **Extend the existing admin-users API (selected):** add password reset and administrator-set-password operations to the existing `/admin/users/{id}` controller/service, reusing role checks, user mapping, session revocation, and audit facilities. This keeps the contract and authorization boundary cohesive.
2. Add a separate password-admin controller/service. This separates endpoints but duplicates the existing admin authorization and account mutation path without a current need.
3. Add frontend-only controls. Rejected because there is no backend contract and the actions would not work.

## Design
- Backend: add an admin-only reset endpoint that creates a cryptographically random temporary password and returns it only in that successful response. Add an admin-only set-password endpoint accepting a new password. Both hash before persistence, leave `must_change_password=false`, keep existing sessions valid, and record distinct audit events. Do not return submitted passwords from set-password.
- Frontend: display create/reset temporary passwords in a modal; after dismissal clear the value from component state, and never show it again. The set-password modal accepts and validates a password of at least 8 characters. Use icon buttons with accessible labels and tooltips for row operations. Enable/disable uses a styled in-app confirmation modal.
- Desktop shell: add a logout icon below the service-online indicator; show a styled confirmation dialog, then call the existing auth store/API logout flow and navigate to the login entry on confirmation. Cancel leaves the current session unchanged.
- Backend password validation: change registration DTO validation, shared user validation, and initial administrator bootstrap validation consistently from 12 to 8 minimum; retain the 72-byte maximum.
- Verification: add backend tests for admin authorization, hashing, one-time response behavior, audit/session revocation, and minimum length; add frontend API/view tests for action wiring, modal/password lifecycle, and confirmations. Run each repository's focused and full verification commands.

## Constraints and calls
- User selected approach 1. User clarified that users are not required to change their password at next login and that password reset/change must not revoke existing sessions; the new password takes effect for subsequent logins.
- Existing Vue 3/TypeScript and Spring Boot/JDBC patterns should be retained.
- The generated password is returned only at mutation time; API list/read responses must not expose it.
- Scope is limited to `jitsi-meet-web` and `jitsi-meet-api`; deployment/release is not included unless separately requested.
- For logout, the backend requirement is satisfied by the existing `POST /auth/logout` endpoint; no new backend logout route is needed. Verify its session revocation and cookie clearing behavior while adding desktop UI wiring.

## Remaining implementation calls
- Choose endpoint names/DTOs consistent with controller conventions.
- Use existing modal/icon/tooltip patterns if present; otherwise implement accessible scoped components/styles within the current page.
- Decide whether successful set-password should show a simple confirmation or keep the modal open; no plaintext should remain after success.
