# Mobile Invite Join Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Route invitees from the web-join button to an authenticated mobile meeting page that joins using the cached Chinese name without exposing Jitsi's mobile app/browser interstitial.

**Architecture:** Add a protected `/mobile` route under the app's `/cm/` base and a focused mobile meeting view. Reuse `MeetingStage`/`JitsiFrame` with an explicit route-scoped prop for Jitsi's `disableDeepLinking` option; leave generic and desktop routes unchanged. Change only the invite page's web action to the mobile route.

**Tech Stack:** Vue 3, Vue Router, TypeScript, Jitsi External API, Node.js `node:test` regression tests, Vite.

**Spec:** `docs/superpowers/specs/2026-12-03-mobile-invite-join-design.md`

## Global Constraints

- Keep **Reopen desktop** behavior unchanged.
- Keep `/cm/desktop` behavior unchanged.
- Do not change server, Jitsi service, media, network, Electron, or authentication mechanisms.
- Do not place credentials in invite URLs.
- Preserve `room` and `subject` across invite routing and login redirect.
- Invalid or missing room values must not mount Jitsi.
- Use cached `cloudmeet-user-v1` Chinese name as the Jitsi display name; add no nickname prompt.
- Scope mobile-interstitial bypass only to `/cm/mobile`; generic meeting and desktop entries stay unchanged.

## Review Focus

- Missing, malformed, or duplicate `room` query → reject safely and do not mount Jitsi (mobile view tests).
- Subject contains spaces, Chinese text, or reserved URL characters → survives the invite button URL round trip (invite URL tests).
- Unauthenticated invitee → login redirect retains the complete `/cm/mobile` target (router guard test).
- Authenticated user has no usable cached display name → fail closed with a clear message; do not join as an unrelated fallback identity (mobile view test).
- Mobile-only Jitsi setting → no interstitial on mobile route and no config change on generic/desktop routes (JitsiFrame config test).

---

### Task 1: Route invite web joins to a protected mobile meeting page

**Files:**
- Modify: `src/views/InviteView.vue`
- Modify: `src/router/index.ts`
- Create: `src/views/MobileMeetingView.vue`
- Test: `tests/mobile-invite-join.test.mjs`

**Interfaces:**
- Consumes: existing `getUser(): CloudMeetUser | null`, `MeetingStage`, router `requiresAuth` guard.
- Produces: route name `mobile-meeting`, path `/mobile`, query props `room` and `subject`; view passes `roomName`, `subject`, cached `displayName`, and mobile mode to `MeetingStage`.

- [x] **Step 1: Write failing route and invite tests** asserting the invite web action targets `/mobile` with encoded room and subject; route `/mobile` requires auth and maps its query into view props; invalid/missing room does not render `MeetingStage`.
- [x] **Step 2: Run focused tests and verify failure** with `node --test tests/mobile-invite-join.test.mjs`.
- [x] **Step 3: Implement invite target, protected route, and mobile view.** Validate the room as exactly nine sanitized digits; use `getUser()?.name.trim()`; show a clear error instead of mounting Jitsi if either is invalid/missing. Preserve subject in the view and the auth guard's fullPath redirect.
- [x] **Step 4: Run focused tests and verify pass** with `node --test tests/mobile-invite-join.test.mjs`.

### Task 2: Reuse meeting lifecycle with route-scoped mobile joining

**Files:**
- Modify: `src/components/MeetingStage.vue`
- Modify: `src/components/JitsiFrame.vue`
- Test: `tests/mobile-invite-join.test.mjs`

**Interfaces:**
- Consumes: Task 1 mobile view contract.
- Produces: optional `mobileBrowserJoin` boolean prop on `MeetingStage` and `JitsiFrame`, default `false`; when true, `MeetingStage` checks the meeting/password state, auto-joins open rooms with the authenticated nickname, and retains the password gate for locked rooms. `JitsiFrame` sets Jitsi config `disableDeepLinking: true`. Existing non-mobile callers retain current behavior.

- [x] **Step 1: Add failing tests** asserting the mobile view opts into `mobileBrowserJoin`, the flag conditionally sets `disableDeepLinking: true`, and the default path does not set it.
- [x] **Step 2: Run the focused test and verify failure** with `node --test tests/mobile-invite-join.test.mjs`.
- [x] **Step 3: Implement the optional prop chain, mobile-only automatic join/password validation, and conditional Jitsi config.** Keep it false by default; do not alter global Jitsi configuration or the existing mobile promo setting.
- [x] **Step 4: Run focused tests and verify pass** with `node --test tests/mobile-invite-join.test.mjs`.

### Task 3: Full regression and production build verification

**Files:**
- Verify only: `tests/mobile-invite-join.test.mjs`, full test suite, production output.

- [x] **Step 1: Run regression suite** with `npm test`; expected all tests pass.
- [x] **Step 2: Run production build** with `npm run build`; expected Vue type-check and Vite build pass.
- [x] **Step 3: Inspect generated assets** to confirm the Jitsi URL remains the checked-in `VITE_JITSI_SERVER` value and no secrets or credentials were added to the mobile invite URL.
- [ ] **Step 4: Manual Android verification**: invite page → web join → login if needed → `/cm/mobile`; confirm Chinese display name, no mobile app/browser choice page, successful `videoConferenceJoined`, and clean leave. Confirm the desktop button still uses the existing custom-protocol flow.
