# Web Minutes Toggle Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task.

**Goal:** Make “继续总结” and “停止总结” update minutes scheduling without requiring Jitsi transcription start/stop confirmation.

**Architecture:** Keep the existing authenticated minutes API and refresh flow. Remove transcription commands and event waiting from the minutes scheduling toggle; leave independent Jitsi subtitle/recording behavior untouched.

**Tech Stack:** Vue 3, TypeScript, project regression tests (`node --test`), Vite/Vue TypeScript build.

**Spec:** `docs/superpowers/specs/2026-12-11-meeting-minutes-toggle-and-jigasi-presence-design.md`

## Global Constraints
- Toggle continues to require host authorization and recorded disclosure before enabling.
- Never start or stop Jitsi transcription as a side effect of minutes scheduling.
- Do not deploy or modify runtime configuration.

## Review Focus
- API failure must retain existing error handling and refresh persisted state.
- Toggle must not call Jitsi recording commands.
- The opposite direction (disable scheduling) must continue to work through the same API.

---

### Task 1: Decouple scheduling toggle from Jitsi transcription

**Files:**
- Modify: `src/components/MeetingStage.vue`
- Test: Add a regression test in the existing `tests/` test harness; inspect test conventions before choosing exact file.

**Interfaces:**
- Consumes: existing `setMeetingSummaryEnabled(roomName, hostKey, enabled)` and `refreshMinutes()`.
- Produces: `toggleMinutesSummary()` performs API state update and refresh without `startRecording`, `stopRecording`, or `waitForTranscriptionStatus`.

- [ ] Write a failing regression test asserting enable and disable call the minutes API without requiring transcription-status events.
- [ ] Run the focused regression test and confirm the expected failure.
- [ ] Implement the minimal toggle change, retaining busy/error/authorization guards.
- [ ] Run focused test, `npm test`, and `npm run build` in `D:/code/jitsi/cloudmeet-app-web`.
