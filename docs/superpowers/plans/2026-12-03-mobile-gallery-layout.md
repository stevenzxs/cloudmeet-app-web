# `/cm/mobile` Gallery Layout Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Keep `/cm/mobile` in Jitsi's responsive participant tile view for the entire meeting, including after participant video selection.

**Architecture:** Extend the existing `MeetingStage.vue` tile-view controller rather than styling iframe video nodes independently. Scope the enforcement to the mobile-browser meeting flow, reuse existing responsive grid and paging behavior, and add regression coverage for both persistent mobile gallery and unchanged non-mobile behavior.

**Tech Stack:** Vue 3, TypeScript, existing Jitsi Meet External API wrapper, Vitest.

**Spec:** `docs/superpowers/specs/2026-12-03-mobile-gallery-layout-design.md`

## Global Constraints

- Apply persistent gallery behavior only to `/cm/mobile` web meetings.
- Use Jitsi native tile view and existing responsive grid/paging calculations.
- Do not change `VITE_JITSI_SERVER`; build with checked-in configuration.
- DOM access to the Jitsi iframe requires same-origin page and iframe.
- Do not change desktop or Android-native meeting behavior.

## Review Focus

- A mobile meeting becomes joined after the initial layout hook: ensure gallery enforcement runs after join and after iframe readiness.
- A participant click or pin action selects a speaker: verify the mobile meeting returns/remains in tile view.
- A Jitsi API event or delayed layout callback races with enforcement: verify repeated enforcement is safe and does not cause an activation loop.
- One participant or a large participant count changes grid dimensions: verify existing sizing and paging paths remain in use.
- Non-mobile meeting modes share the component: verify their layout and participant click behavior remain unchanged.

---

### Task 1: Pin mobile gallery behavior in regression tests

**Files:**
- Test: existing `MeetingStage.vue` test file(s) covering layout changes and Jitsi API commands (locate before editing).
- Modify: `src/components/MeetingStage.vue` only if testability requires a narrowly scoped seam; prefer exercising existing behavior through the component/API mock.

**Interfaces:**
- Consumes: existing `mobileBrowserJoin` prop and Jitsi API mock conventions.
- Produces: tests that distinguish mobile-browser gallery persistence from desktop/default layout behavior.

- [ ] **Step 1: Add failing tests** asserting mobile-browser join activates tile view and a participant selection/layout-change attempt does not leave it in gallery mode; assert the equivalent non-mobile path is not newly forced into gallery.
- [ ] **Step 2: Run the focused test file** with the repository's existing test command and verify the new persistence assertion fails for the current implementation.

### Task 2: Enforce gallery for mobile-browser meetings

**Files:**
- Modify: `src/components/MeetingStage.vue` layout activation/enforcement logic around existing `applyTileViewLayout` and Jitsi API event handlers.
- Test: tests added in Task 1.

**Interfaces:**
- Consumes: `mobileBrowserJoin`, existing tile count/layout state, and `JitsiMeetExternalAPI.executeCommand`.
- Produces: mobile-only persistent native tile view, reusing existing grid sizing and paging.

- [ ] **Step 1: Implement the smallest mobile-only enforcement** so join and relevant user/API layout changes leave tile view enabled; avoid altering non-mobile event handling.
- [ ] **Step 2: Run focused tests** and verify mobile persistence and non-mobile regression assertions pass.
- [ ] **Step 3: Run all unit tests** with `npm test` and verify the complete suite passes.

### Task 3: Build and verify the release candidate locally

**Files:**
- Verify generated output only; no further source changes unless a prior task exposes a failure.

- [ ] **Step 1: Run `npm run build`** with checked-in configuration.
- [ ] **Step 2: Inspect generated JavaScript** and verify the intended Jitsi iframe origin is present and `https://192.168.199.202` is not embedded as the default Electron entry origin.
- [ ] **Step 3: Run `git diff --check`** and review the final diff for mobile-only scope, use of existing paging/sizing, and unchanged desktop/Android behavior.

## Execution Notes

- Do not commit, push, publish, or deploy unless separately requested.
- Same-origin iframe behavior must be checked in an appropriate runtime/browser verification before claiming strict DOM-grid behavior is validated.
