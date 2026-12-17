# Meeting Minutes Panel Transcription Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Make opening/closing the minutes panel start/stop transcription and minutes generation together, while the footer action remains minutes-only.

**Architecture:** Keep orchestration in `MeetingStage.vue` using Jitsi transcription status events and the existing minutes API. Extend the current source-level regression tests to pin the separation of responsibilities and user-facing wording.

**Tech Stack:** Vue 3, TypeScript, Jitsi External API, Node.js built-in test runner.

**Spec:** `docs/superpowers/specs/2026-12-11-meeting-minutes-panel-transcription-design.md`

## Global Constraints

- Preserve moderator/host access checks and the participant-disclosure gate.
- Footer “继续总结 / 停止总结” changes only minutes generation.
- Panel open starts transcription and minutes generation; panel close stops both.
- Use “纪要总结” in place of “总结调度” in user-facing copy.

## Review Focus

- Missing disclosure must not start transcription or minutes generation; pin the gate in the panel behavior test.
- Jitsi transcription status timeout must not falsely show a successful panel transition; cover timeout handling in the transcription test.
- Moderator loss or meeting leave while the panel is open must not leave transcription active; cover teardown in the panel behavior test.
- Footer changes must not issue Jitsi transcription commands; keep a dedicated isolation assertion.
- Open/close operations must have symmetric API effects; assert start/enable and stop/pause pairs.

---

### Task 1: Pin panel and footer ownership with failing regression tests

**Files:**
- Modify: `scripts/meeting-minutes-transcription.test.mjs`
- Modify: `tests/meeting-minutes-panel.test.cjs`

**Interfaces:**
- Consumes `toggleMinutesPanel`, `toggleMinutesSummary`, and the existing Jitsi status event/command conventions in `MeetingStage.vue`.
- Produces assertions for panel start/stop behavior and footer minutes-only behavior.

- [ ] **Step 1: Add assertions** that panel opening starts transcription and enables minutes; closing stops transcription and pauses minutes; footer toggle contains no transcription commands; eligibility/disclosure and “纪要总结” copy remain enforced.
- [ ] **Step 2: Run the two focused tests** with `node --test scripts/meeting-minutes-transcription.test.mjs tests/meeting-minutes-panel.test.cjs`.
- [ ] **Step 3: Confirm RED** because the current panel handler only toggles UI/fetches data and the footer already lacks transcription commands.

### Task 2: Implement the confirmed orchestration

**Files:**
- Modify: `src/components/MeetingStage.vue`

**Interfaces:**
- Consumes the existing `setMeetingSummaryEnabled`, `waitForTranscriptionStatus` pattern from Git history, `minutesControlsVisible`, and `minutesDisclosureRecorded`.
- Produces panel open/close orchestration without changing footer ownership.

- [ ] **Step 1: Restore a bounded transcription-status waiter** using `transcribingStatusChanged`, with timeout and connection identity checks.
- [ ] **Step 2: Update the panel transition handler** so opening requires disclosure and joined moderator status, then starts transcription and enables minutes; closing stops transcription and pauses minutes. Reconcile failure state rather than presenting an unconfirmed transition as successful.
- [ ] **Step 3: Ensure panel teardown on eligibility loss/unmount** stops an active transcription session and pauses minutes when the current meeting remains actionable.
- [ ] **Step 4: Keep the footer handler minutes-only** and update its error/tooltip/status copy to use “纪要总结”.
- [ ] **Step 5: Run focused tests**, then the full project test suite and production build.

### Task 3: Verify and review the final diff

**Files:**
- Review: `src/components/MeetingStage.vue`, `scripts/meeting-minutes-transcription.test.mjs`, `tests/meeting-minutes-panel.test.cjs`

- [ ] **Step 1: Check** `git diff --check`, focused tests, full test suite, and `npm run build`.
- [ ] **Step 2: Confirm** no unrelated files or deployment configuration changed.
