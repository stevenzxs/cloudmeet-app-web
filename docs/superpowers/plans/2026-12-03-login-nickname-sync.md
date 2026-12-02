# Login Nickname Sync Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Ensure approved Web logins persist the profile's Chinese name as the invite-join nickname in `cloudmeet-user-v1`.

**Architecture:** Keep invite flow unchanged. After approved login, auth store synchronizes a non-empty `chineseName` through the existing `saveUser` helper, preserving its user ID behavior.

**Tech Stack:** Vue 3, TypeScript, Node.js regression scripts.

**Spec:** `docs/superpowers/specs/2026-12-03-login-nickname-sync-design.md`

## Global Constraints

- Only synchronize nickname after an approved login.
- Do not overwrite the nickname cache when `chineseName` is empty or whitespace.
- Do not change server auth, desktop nickname flow, or invite flow.

## Review Focus

- Approved user with a Chinese name writes that name to local storage.
- Approved user with an empty or whitespace-only Chinese name leaves any existing nickname untouched.
- Repeated login preserves the existing user ID through `saveUser`.

---

### Task 1: Persist approved login nickname

**Files:**
- Modify: `src/stores/auth.ts`
- Test: `scripts/auth-nickname-sync.test.cjs`
- Modify: `scripts/run-regression.cjs`

**Interfaces:**
- Consumes: `authApi.login(input): Promise<UserProfile>` and `saveUser(name): Promise<CloudMeetUser>`.
- Produces: `useAuthStore().login` persists a non-empty profile `chineseName` after verifying status is `APPROVED`.

- [ ] **Step 1: Write failing regression tests**

Add `auth-nickname-sync.test.cjs` to extract/evaluate the auth store logic with mocked `authApi` and `saveUser`; assert successful approved login stores the Chinese name and whitespace-only name does not call `saveUser`.

- [ ] **Step 2: Run the test and verify it fails**

Run: `node scripts/auth-nickname-sync.test.cjs`
Expected: fail because approved login does not yet synchronize the nickname.

- [ ] **Step 3: Implement the minimal synchronization**

Import `saveUser` from `./user`; after the approved-status check, await `saveUser(user.chineseName)` only if `user.chineseName.trim()` is non-empty, then assign `profile.value` as before.

- [ ] **Step 4: Register and run regression test**

Register the test in `scripts/run-regression.cjs` and run `npm test`.
Expected: all regression checks pass.

- [ ] **Step 5: Build**

Run: `npm run build`
Expected: Vue type-check and Vite production build succeed.
