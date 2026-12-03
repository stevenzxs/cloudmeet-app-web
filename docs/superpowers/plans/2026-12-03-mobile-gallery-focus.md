# `/cm/mobile` Gallery and Fullscreen Focus Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Give mobile browser meetings a scrollable one/two-column participant gallery with a top-right local video overlay and browser-fullscreen single-participant focus on double-click.

**Architecture:** Extend `MeetingStage.vue`'s mobile-only Jitsi iframe integration. Reuse participant tile DOM/tracks, add mobile-specific responsive layout styling, and keep a separate focused participant/fullscreen state synchronized with the browser Fullscreen API. Preserve the existing desktop and Android paths.

**Tech Stack:** Vue 3, TypeScript, Jitsi Meet External API/iframe DOM, Node.js regression tests, Vite.

**Spec:** `docs/superpowers/specs/2026-12-03-mobile-gallery-focus-design.md`

## Global Constraints

- Apply the new behavior only to `/cm/mobile` web meetings (`mobileBrowserJoin && mode === 'web'`).
- Portrait uses one remote-video column; landscape uses two columns with tile width matching portrait sizing.
- Keep local video as a small top-right overlay in gallery mode; hide it and all other participants in focused fullscreen mode.
- Double-click enters browser fullscreen focused on the selected remote participant; exit restores the gallery.
- Keep desktop and Android-native meeting behavior unchanged.
- Reuse existing Jitsi participant video elements/tracks; do not create duplicate streams.
- Do not alter `.env`, Jitsi server settings, or deployment state.
- Same-origin iframe access must be verified at runtime before claiming end-to-end behavior.

## Review Focus

- Missing/cross-origin iframe DOM: mobile layout handlers must fail safely and not affect desktop or meeting controls.
- Local participant tile mistaken for a remote tile: it must remain the top-right overlay and must not become a remote-focus target.
- Landscape resize/rotation during a meeting: switch between one and two columns without widening tiles or losing scroll position unnecessarily.
- Fullscreen request rejection or browser-driven exit: clear focused state and leave/restore the gallery correctly.
- Focused participant leaves or loses video: exit focus or fall back to gallery rather than leaving a blank fullscreen surface.

---

### Task 1: Mobile responsive gallery styling and local-video overlay

**Files:**
- Modify: `src/components/MeetingStage.vue` mobile-only iframe styling/layout integration.
- Test: `tests/mobile-gallery-layout.test.mjs`.

**Interfaces:**
- Consumes: `mobileBrowserJoin`, `mode`, existing Jitsi iframe document access, and participant/local tile IDs.
- Produces: idempotent mobile gallery style installation/cleanup, scoped to mobile web meetings.

- [ ] **Step 1: Add failing tests** asserting portrait one-column, landscape two-column with portrait-constrained tile width, vertical overflow, local top-right overlay, and mobile-only scoping.
- [ ] **Step 2: Run the focused test** with `node --test tests/mobile-gallery-layout.test.mjs`; confirm the new layout assertions fail before implementation.
- [ ] **Step 3: Implement mobile-only iframe layout styles** in `MeetingStage.vue`, using a resize/orientation refresh mechanism already owned by the component where possible; ensure style installation is idempotent and removed with listener cleanup.
- [ ] **Step 4: Run the focused tests** and confirm all gallery geometry/scoping assertions pass.

### Task 2: Browser fullscreen single-participant focus

**Files:**
- Modify: `src/components/MeetingStage.vue` mobile participant double-click handler and fullscreen lifecycle.
- Test: `tests/mobile-gallery-layout.test.mjs`.

**Interfaces:**
- Consumes: Task 1 mobile gallery style lifecycle, Jitsi participant tile IDs, `meetingStageRoot`, and browser `requestFullscreen`/`fullscreenchange` APIs.
- Produces: mobile-only `focusedParticipantId` state and handlers to enter/exit browser fullscreen and restore the gallery.

- [ ] **Step 1: Add failing tests** asserting remote double-click requests fullscreen and selects only that participant, local-tile double-click does not select another participant, rejected requests restore gallery, and `fullscreenchange` exit clears focus.
- [ ] **Step 2: Run the focused tests** and confirm the fullscreen behavior assertions fail before implementation.
- [ ] **Step 3: Implement mobile fullscreen focus** without routing the mobile interaction through desktop `openParticipantMainView`; keep focus presentation separate from existing desktop fullscreen state and listen to the browser's actual fullscreen state.
- [ ] **Step 4: Add focused-participant lifecycle handling** so participant departure/video loss clears focus and restores gallery; remove listeners/state on unmount and iframe replacement.
- [ ] **Step 5: Run focused tests** and confirm entry, exit, rejection, local-tile, and participant-loss cases pass.

### Task 3: Regression, production build, and deployed runtime verification

**Files:**
- Verify only: `src/components/MeetingStage.vue`, `tests/mobile-gallery-layout.test.mjs`, generated `dist/`.

**Interfaces:**
- Consumes: completed mobile gallery and fullscreen behavior.
- Produces: regression evidence for mobile plus unchanged desktop/Android behavior and build verification.

- [ ] **Step 1: Run `node --test tests/mobile-gallery-layout.test.mjs`** and confirm all mobile behavior assertions pass.
- [ ] **Step 2: Run `npm test`** and confirm the complete regression suite passes.
- [ ] **Step 3: Run `npm run build`** using the current checked-in configuration without editing `.env`.
- [ ] **Step 4: Inspect generated JavaScript** for the intended current runtime Jitsi origin behavior; reject an unintended hardcoded internal iframe default.
- [ ] **Step 5: Run `git diff --check`** and inspect the final diff for mobile-only scope and desktop/Android isolation.
- [ ] **Step 6: In a valid public meeting at `https://cloudmeet.stevenzxs.cn`, verify page and Jitsi iframe origins, the served `MeetingStage` asset, portrait/landscape layouts, double-click fullscreen focus, and restoration after exit. A page without a valid meeting/iframe is insufficient evidence.

## Execution Notes

- The last valid deployment run used `same-origin` runtime resolution and a missing/invalid room at `/cm/mobile` produced no Jitsi iframe, so browser origin and meeting interaction verification require a valid meeting.
- Do not change build configuration, commit, push, publish, or deploy unless separately requested.
