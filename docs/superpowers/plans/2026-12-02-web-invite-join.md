# Web Invite Join Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Allow invitees to join the web meeting directly after login, using the invited room and their synced local nickname, without the generic join dialog.

**Architecture:** Add a web-join link on the invite view that targets the existing web meeting route and uses it as the login redirect when unauthenticated. The meeting view receives an explicit invite-join marker and performs automatic join preparation; only a password gate is shown when needed, while existing generic entry behavior remains unchanged.

**Tech Stack:** Vue 3, TypeScript, Vue Router, existing meeting API/session store and Vitest (where applicable).

**Spec:** `docs/superpowers/specs/2026-12-02-web-invite-join-design.md`

## Global Constraints
- Do not include a nickname in the shared invite URL.
- Preserve desktop auto-launch and the existing retry button behavior.
- Reuse existing meeting validation and session handling; do not show the generic join dialog for the invite-web flow.
- Keep `VITE_JITSI_SERVER` unchanged.

## Review Focus
- Unauthenticated invitee: login redirect retains room and subject; test invite link routing and post-login redirect.
- Authenticated invitee with no meeting password: direct join with synchronized local nickname; test no generic join dialog.
- Password-protected meeting: password-only gate, no room/name form; test wrong and correct password behavior using current validation path.
- Missing local nickname or malformed room: fail safely without joining or silently using an unrelated room; test fallback/error behavior.
- Ordinary direct meeting navigation and desktop invite behavior: unchanged; test non-invite page and invite desktop link regression.

---

### Task 1: Route web invitees through login to the target meeting

**Files:**
- Modify: `src/views/InviteView.vue`
- Test: existing invite/router tests or a focused new test alongside project test conventions.

**Interfaces:**
- Produces: a router-resolved web join destination preserving `roomName` and `subject`, and a login redirect when unauthenticated.

- [ ] **Step 1: Add a failing test** asserting the web entry targets the meeting route with room and subject, does not include a nickname, and routes through login when unauthenticated.
- [ ] **Step 2: Run the focused test and confirm it fails for the missing web entry.**
- [ ] **Step 3: Add the web-join action without changing desktop auto-launch or retry link.** Use the router/base-aware route location rather than a hard-coded origin/path.
- [ ] **Step 4: Run the focused test and confirm it passes.**

### Task 2: Automatically join invited web meetings, with password-only prompting

**Files:**
- Modify: `src/router/index.ts`
- Modify: `src/views/MeetingView.vue`
- Modify: `src/components/MeetingStage.vue`
- Test: focused meeting-flow tests following existing project conventions.

**Interfaces:**
- Consumes: target meeting route from Task 1.
- Produces: an explicit invite-web mode passed into the meeting stage, which distinguishes invite auto-join from ordinary navigation.

- [ ] **Step 1: Add failing tests** for invite auto-join using the synced local nickname, suppression of the generic join dialog, and password-only prompting when required; also test unchanged ordinary meeting navigation.
- [ ] **Step 2: Run the focused tests and confirm the invite-flow assertions fail.**
- [ ] **Step 3: Implement invite-specific automatic join preparation.** Reuse existing session persistence and meeting validation. If no password is required, save the session and join; if required, show only a password prompt. Do not silently join when the local nickname is missing.
- [ ] **Step 4: Run the focused tests and confirm all pass.**

### Task 3: Verify build and regression behavior

**Files:**
- No additional source files unless verification exposes a defect.

- [ ] **Step 1: Run the web test suite.**
- [ ] **Step 2: Run `npm run build` from `jitsi-meet-web`.**
- [ ] **Step 3: Inspect generated assets for the configured Jitsi server URL and verify no `/cm/` base-path regression.**
