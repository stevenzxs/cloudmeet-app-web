# Mobile Browser Meeting Toolbar Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Give `/cm/mobile` a four-action, evenly spaced meeting toolbar with secondary actions in a More sheet.

**Architecture:** Keep `CustomToolbar` as the source of meeting actions and state. Pass an explicit route-specific mode from `MobileMeetingView` through `MeetingStage`; conditionally render a four-button primary row and a bottom sheet only in that mode, leaving Android and desktop branches unchanged.

**Tech Stack:** Vue 3 `<script setup>` + TypeScript, scoped CSS, Node.js regression tests.

**Spec:** `docs/superpowers/specs/2026-12-03-mobile-toolbar-design.md`

## Global Constraints

- The toolbar mode is explicitly enabled by the `/cm/mobile` route; never infer it from user agent, viewport, or Android embedding.
- Do not change desktop or Android toolbar behavior.
- Preserve existing Jitsi commands/state handling and end-meeting confirmation choices.
- Mobile primary actions, in order: audio, video, More, end meeting; audio/video labels reflect the next action.
- More contains screen sharing, participants, chat, and all other available toolbar actions.
- Unsupported screen sharing is disabled or clearly indicated.

## Review Focus

- Route isolation: `/cm/mobile` enables the new toolbar and other routes do not — test route prop wiring and opt-in.
- Android isolation: Android keeps its existing More drawer and device controls — test mode branch does not replace Android markup.
- State drift: audio/video labels and icons match Jitsi mute state — test reactive bindings remain state-driven.
- Missing optional/role tools: moderator-only and feature-gated actions remain accessible under More — test their placement and conditions.
- Narrow mobile widths: four actions remain visible and evenly distributed without horizontal overflow — verify CSS contract and responsive layout.

---

### Task 1: Add explicit route-to-toolbar mode and regression coverage

**Files:**
- Modify: `src/views/MobileMeetingView.vue`
- Modify: `src/components/MeetingStage.vue`
- Test: `scripts/mobile-meeting-layout.test.mjs`

**Interfaces:**
- `MobileMeetingView` passes a dedicated boolean toolbar-mode prop to `MeetingStage` only for the `/mobile` route.
- `MeetingStage` accepts that prop and passes it to `CustomToolbar`.

- [ ] **Step 1: Add failing route wiring assertions**
  - Assert `MobileMeetingView.vue` explicitly opts into the mobile-browser toolbar mode.
  - Assert `MeetingStage.vue` forwards the mode to `CustomToolbar`.
  - Assert the mode is not inferred from user agent or viewport.
- [ ] **Step 2: Run the focused test and verify it fails**
  - Run: `node --test scripts/mobile-meeting-layout.test.mjs`
  - Expected: new route-wiring assertion fails before implementation.
- [ ] **Step 3: Implement the prop chain**
  - Use a clearly named boolean such as `mobileBrowserToolbar` from `MobileMeetingView` → `MeetingStage` → `CustomToolbar`.
- [ ] **Step 4: Run focused tests**
  - Run: `node --test scripts/mobile-meeting-layout.test.mjs`
  - Expected: all focused assertions pass.

### Task 2: Render four primary actions and secondary More sheet

**Files:**
- Modify: `src/components/CustomToolbar.vue`
- Test: `scripts/mobile-meeting-layout.test.mjs`

**Interfaces:**
- `CustomToolbar` consumes the explicit `mobileBrowserToolbar?: boolean` prop.
- Existing handlers and state remain the action source: `toggleAudio`, `toggleVideo`, `toggleMobileMore`, `toggleScreenShare`, `toggleParticipants`, `toggleChat`, existing optional-action handlers, and `toggleEndMenu`.

- [ ] **Step 1: Add failing toolbar structure assertions**
  - Assert the mobile-browser branch contains exactly four primary action slots in order: audio, video, More, end meeting.
  - Assert More contains screen sharing, participants, chat and the existing optional/role-dependent tools.
  - Assert existing Android More markup remains guarded by `androidEmbed` and desktop markup remains on its existing path.
- [ ] **Step 2: Run focused test and verify it fails**
  - Run: `node --test scripts/mobile-meeting-layout.test.mjs`
  - Expected: mobile-toolbar structure assertions fail before implementation.
- [ ] **Step 3: Implement the mobile-browser toolbar branch**
  - Keep audio/video icon and label bindings reactive to the existing mute states.
  - Use four equal flex slots with `justify-content: space-around`-like distribution; allow narrow labels to fit without horizontal scrolling.
  - Reuse the current bottom-sheet layer pattern, but scope its visibility to the explicit mobile-browser mode and keep Android presentation unchanged.
  - Move every non-primary action into More for this mode, preserving its existing permission/availability conditions and handlers.
  - Keep end meeting’s current confirmation menu behavior.
  - Disable or explain unsupported screen sharing using existing capability/blocked state where available.
- [ ] **Step 4: Run focused test and verify it passes**
  - Run: `node --test scripts/mobile-meeting-layout.test.mjs`
  - Expected: PASS.

### Task 3: Verify platform isolation and build

**Files:**
- Test: `scripts/mobile-meeting-layout.test.mjs`
- Verify: `src/components/CustomToolbar.vue`, `src/components/MeetingStage.vue`, `src/views/MobileMeetingView.vue`

- [ ] **Step 1: Run the complete regression suite**
  - Run: `npm test`
  - Expected: all tests pass, including the new route and toolbar assertions.
- [ ] **Step 2: Build production assets**
  - Run: `npm run build`
  - Expected: build succeeds without Vue/TypeScript errors.
- [ ] **Step 3: Review final diff**
  - Confirm only `/cm/mobile` presentation changes, desktop/Android behavior is preserved, all More actions are reachable, and four-button order/distribution matches the spec.
