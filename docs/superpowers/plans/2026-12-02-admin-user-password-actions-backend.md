# Admin User Password Actions Backend Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Add admin-only reset/set password API operations and consistently lower account password minimum length to 8 without revoking existing sessions.

**Architecture:** Extend the existing `/admin/users/{id}` controller and service. Reuse UserService for BCrypt validation/encoding, UserMapper for persisted password updates, and AdminAuditMapper for distinct audit events. Reset returns a generated password once; set-password never returns plaintext.

**Tech Stack:** Java 17, Spring Boot 3.5, Jakarta Validation, JDBC, BCrypt, Maven/JUnit.

**Spec:** `jitsi-meet-web/docs/superpowers/specs/2026-12-02-admin-user-password-actions-design.md`

## Global Constraints
- Minimum password length is 8 characters.
- Maximum password length remains 72 UTF-8 bytes.
- Password reset/set does not revoke existing sessions.
- Do not set `must_change_password=true`; users are not required to change password at next login.
- Plaintext passwords are never persisted; reset password is returned only in the mutation response.
- Preserve existing bcrypt work factor and admin authorization boundaries.

## Review Focus
- Non-admin requests cannot reset/set passwords: controller tests assert forbidden/denied behavior.
- Unknown user IDs cannot mutate: service/controller tests assert not-found behavior.
- Passwords under 8 characters or over 72 UTF-8 bytes are rejected, including multibyte input: service/DTO validation tests.
- Reset response contains generated credential only once while list/get DTO remains null: service/controller tests.
- Existing sessions remain valid and must-change flag remains unchanged/false after password changes: service tests assert no session revocation and persisted flag behavior.

---

### Task 1: Password validation minimum

**Files:**
- Modify: `jitsi-meet-api/src/main/java/com/jitsimeet/api/auth/dto/RegisterRequest.java`
- Modify: `jitsi-meet-api/src/main/java/com/jitsimeet/api/auth/UserService.java`
- Modify: `jitsi-meet-api/src/main/java/com/jitsimeet/api/admin/AdminUserService.java`
- Test: `jitsi-meet-api/src/test/java/com/jitsimeet/api/auth/UserServiceTest.java`
- Test: `jitsi-meet-api/src/test/java/com/jitsimeet/api/admin/InitialAdminBootstrapTest.java`

**Interfaces:**
- Consumes: existing `RegisterRequest`, `UserService`, and bootstrap validation.
- Produces: consistent minimum of 8 characters with the existing 72 UTF-8-byte maximum.

- [ ] **Step 1: Add failing tests** for registration and bootstrap accepting 8 characters, rejecting 7, and rejecting passwords above 72 UTF-8 bytes.
- [ ] **Step 2: Run focused tests** with `mvn -Dtest=UserServiceTest,InitialAdminBootstrapTest test` from `jitsi-meet-api`; confirm the new 8-character acceptance test fails before implementation.
- [ ] **Step 3: Change minimum validation** from 12 to 8 in the DTO, shared service, and bootstrap check without altering maximum-byte validation.
- [ ] **Step 4: Run focused tests** with `mvn -Dtest=UserServiceTest,InitialAdminBootstrapTest test`; expect PASS.

### Task 2: Password persistence and DTOs

**Files:**
- Create: `jitsi-meet-api/src/main/java/com/jitsimeet/api/admin/dto/AdminSetPasswordRequest.java`
- Create: `jitsi-meet-api/src/main/java/com/jitsimeet/api/admin/dto/AdminPasswordResponse.java`
- Modify: `jitsi-meet-api/src/main/java/com/jitsimeet/api/auth/UserMapper.java`
- Modify: `jitsi-meet-api/src/main/java/com/jitsimeet/api/auth/UserService.java`
- Test: `jitsi-meet-api/src/test/java/com/jitsimeet/api/auth/UserServiceTest.java`

**Interfaces:**
- Consumes: Task 1 password validation.
- Produces: `UserService.setAdminPassword(UUID userId, String password)` which validates and stores BCrypt hash; `UserMapper.updatePassword(UUID userId, String passwordHash)` returning updated row count. `AdminPasswordResponse(String temporaryPassword)` is the reset response; request DTO accepts `password` with Jakarta validation constraints consistent with 8 characters / 72-byte service validation.

- [ ] **Step 1: Add failing persistence tests** proving an 8-character password is accepted and encoded password matches while raw text is absent from storage.
- [ ] **Step 2: Run** `mvn -Dtest=UserServiceTest test`; expect the new service method test to fail.
- [ ] **Step 3: Implement** `updatePassword` and the service method. Do not alter `must_change_password`, and do not call `SessionRepository`.
- [ ] **Step 4: Run** `mvn -Dtest=UserServiceTest test`; expect PASS.

### Task 3: Admin reset/set endpoints and audit

**Files:**
- Modify: `jitsi-meet-api/src/main/java/com/jitsimeet/api/admin/AdminUserController.java`
- Modify: `jitsi-meet-api/src/main/java/com/jitsimeet/api/admin/AdminUserService.java`
- Test: `jitsi-meet-api/src/test/java/com/jitsimeet/api/admin/AdminUserControllerTest.java`
- Test: add/extend focused admin service tests under `jitsi-meet-api/src/test/java/com/jitsimeet/api/admin/`

**Interfaces:**
- Consumes: Task 2 DTOs and `UserService.setAdminPassword(UUID, String)`.
- Produces: `POST /admin/users/{id}/reset-password` returns `AdminPasswordResponse`; `POST /admin/users/{id}/password` accepts `AdminSetPasswordRequest` and returns 204. Both require admin role. Reset uses `SecureRandom`, returns the credential once, stores its BCrypt hash, and records `USER_PASSWORD_RESET`; set stores the supplied hash and records `USER_PASSWORD_CHANGED`. Neither revokes sessions nor sets must-change.

- [ ] **Step 1: Add failing controller/service tests** for admin guard, reset one-time response, set-password 204, audit event names, missing user, and no session revocation.
- [ ] **Step 2: Run** `mvn -Dtest=AdminUserControllerTest test`; expect new behavior tests to fail.
- [ ] **Step 3: Implement** controller mappings and service mutations using existing admin/user/audit patterns. Keep generated reset password out of list DTOs and logs.
- [ ] **Step 4: Run** `mvn -Dtest=AdminUserControllerTest test`; expect PASS.
- [ ] **Step 5: Run backend suite** with `mvn test`; expect PASS.

### Task 4: Backend integration verification

**Files:**
- Test: `jitsi-meet-api/src/test/java/com/jitsimeet/api/admin/AdminUserControllerTest.java`
- Test: relevant Postgres integration tests if database behavior requires it.

- [ ] **Step 1: Verify** database-backed password update and audit transaction behavior using existing Testcontainers conventions.
- [ ] **Step 2: Run** `mvn verify`; expect all tests and packaging checks to pass.
