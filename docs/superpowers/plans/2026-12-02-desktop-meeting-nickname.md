# Desktop Meeting Nickname Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Prefill desktop join and quick-meeting dialogs with the authenticated user's Chinese name, falling back to the saved desktop nickname.

**Architecture:** `DesktopHomeView.vue` computes a single default nickname from `auth.profile.chineseName` (trimmed, non-empty) or `getUser()?.name`. It passes that value to reusable dialog components through an optional prop; dialogs only apply it when opened, preserving editable form behavior and web defaults.

**Tech Stack:** Vue 3 `<script setup>`, TypeScript, Node built-in test runner, Vite.

**Spec:** `docs/superpowers/specs/2026-12-02-desktop-meeting-nickname-design.md`

## Global Constraints

- Only desktop home join and quick-meeting dialogs change their default nickname.
- Use authenticated Chinese name when present; otherwise use the locally saved desktop nickname.
- Do not add a network request; profile is already available in the auth store.
- Preserve current editability, validation, and submit payload behavior.
- Keep `VITE_JITSI_SERVER` in `.env` at `https://118.193.36.35:8443`; do not override it.

## Review Focus

- Whitespace-only `chineseName` must fall back to the local nickname (test in default selection).
- Missing authenticated profile must fall back to the local nickname (test in default selection).
- Web dialogs must retain their existing local nickname default (test source/component wiring or existing regression pattern).
- Once opened, user-edited nickname must not be overwritten by reactive profile changes (test dialog initialization semantics).
- Blank local fallback must remain blank and existing required-name validation must continue to apply (test default selection and existing validation).

---

### Task 1: Compute and pass the desktop nickname default

**Files:**
- Modify: `src/views/DesktopHomeView.vue`
- Test: `tests/desktop-meeting-nickname.test.mjs`

**Interfaces:**
- Produces: a `meetingNicknameDefault` computed string, using trimmed `auth.profile.value?.chineseName` when non-empty, otherwise `getUser()?.name ?? ''`.
- Consumers: the `defaultDisplayName` props on `CreateDialog` and `JoinDialog`.

- [ ] **Step 1: Write the failing behavior test** asserting the desktop view computes/feeds authenticated Chinese name first, falls back for absent/blank Chinese name, and passes the value to both dialogs.
- [ ] **Step 2: Run `node --test tests/desktop-meeting-nickname.test.mjs`** and verify it fails because the prop/computed value is not present.
- [ ] **Step 3: Implement the computed value and bind `:default-display-name="meetingNicknameDefault"` to both dialogs in `DesktopHomeView.vue`.** Do not change the Web view callers.
- [ ] **Step 4: Run the test** and verify all selection and desktop wiring assertions pass.

### Task 2: Initialize dialog forms from the optional default prop

**Files:**
- Modify: `src/components/CreateDialog.vue`
- Modify: `src/components/JoinDialog.vue`
- Test: `tests/desktop-meeting-nickname.test.mjs`

**Interfaces:**
- Consumes: optional `defaultDisplayName?: string` passed by the desktop home; omitted by Web callers.
- Produces: on each closed-to-open transition, initialize `form.displayName` from `defaultDisplayName` if supplied, otherwise preserve existing `getUser()?.name ?? ''` behavior.

- [ ] **Step 1: Extend the behavior test** to assert both dialogs use the optional default on open, keep the existing local-user default when omitted, and do not bind ongoing profile changes to the editable field.
- [ ] **Step 2: Run `node --test tests/desktop-meeting-nickname.test.mjs`** and confirm the new assertions fail before implementation.
- [ ] **Step 3: Add the optional prop to both dialogs and use it in the existing open watcher**, retaining local nickname fallback for callers that omit the prop.
- [ ] **Step 4: Run `node --test tests/desktop-meeting-nickname.test.mjs`** and verify all assertions pass.

### Task 3: Verify project compatibility

**Files:**
- No additional source files.

**Interfaces:**
- Consumes: both dialog defaults and desktop wiring from Tasks 1–2.

- [ ] **Step 1: Run focused regression tests** with `node --test tests/desktop-meeting-nickname.test.mjs tests/auth-flow.test.mjs tests/desktop-logout.test.mjs` and confirm all pass.
- [ ] **Step 2: Run `npm run build`** from `jitsi-meet-web/` and confirm the production build succeeds without changing `VITE_JITSI_SERVER`.
- [ ] **Step 3: Inspect `src/views/HomeView.vue` callers** and confirm no desktop-only default prop was added there; report any existing failure separately.
