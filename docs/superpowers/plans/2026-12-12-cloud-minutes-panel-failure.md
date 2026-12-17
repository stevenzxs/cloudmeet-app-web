# Cloud Minutes Panel Failure-State Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Keep the Cloud Minutes panel accessible when transcription startup fails, while accurately reporting transcription state and using valid Jitsi start/stop commands.

**Architecture:** Keep the existing `MeetingStage.vue` owner of the panel lifecycle. Represent transcription startup/active/failure in panel state, show the panel after disclosure before awaiting Jitsi confirmation, and retain bounded confirmation for start and stop. Keep summary scheduling independent and preserve host gating.

**Tech Stack:** Vue 3 Composition API, TypeScript, Node `node:test` source regression tests, Vite/Vue typecheck.

**Spec:** `docs/superpowers/specs/2026-12-12-cloud-minutes-panel-failure-design.md`

## Global Constraints

- Change only local CloudMeet Web implementation and regression tests; do not change or deploy production services.
- Preserve moderator eligibility, participant disclosure, and independent summary control.
- Follow the Jitsi External API contract for starting and stopping transcription.
- Never display failed/unconfirmed transcription as active.

## Review Focus

- Disclosure API failure: panel must not open as if setup completed; show a retryable error. Test disclosure rejection.
- Start status timeout: panel stays open, status is failed/unconfirmed, retry is available. Test timeout branch.
- Double-click/retry while startup is pending: no overlapping starts or duplicate disclosure. Test busy guard.
- Stop status timeout or command failure: do not claim transcription stopped; panel can close, and error/status is retained or surfaced appropriately. Test stop arguments and timeout handling.
- Moderator loss/meeting leave during startup: stale completion must not reopen the panel or update the wrong connection. Test generation/eligibility guard.

---

### Task 1: Add regression coverage for panel-first transcription lifecycle

**Files:**
- Modify: `scripts/meeting-minutes-transcription.test.mjs`
- Modify: `tests/meeting-minutes-panel.test.cjs`

**Interfaces:**
- Consumes existing `openMinutesPanel`, `closeMinutesPanel`, `waitForTranscriptionStatus`, `minutesPanelOpen`, `minutesSummaryBusy`, and `minutesControlsVisible` implementation.
- Produces assertions for the expected panel-first behavior and Jitsi argument contract before implementation changes.

- [ ] **Step 1: Add failing assertions** that `minutesPanelOpen` becomes true before awaiting the transcription ON status; an ON timeout/error leaves it open; retry is guarded while busy; disclosure is only recorded once; and start/stop calls pass explicit transcription options/arguments.
- [ ] **Step 2: Run focused tests and verify failure**

Run: `node --test scripts/meeting-minutes-transcription.test.mjs tests/meeting-minutes-panel.test.cjs`
Expected: FAIL on missing panel-first ordering and missing stop arguments.

- [ ] **Step 3: Keep assertions aligned to observable contract** (not implementation-only names except existing component state and handler contracts).
- [ ] **Step 4: Re-run focused tests** and verify they still fail only on the unimplemented behavior.

### Task 2: Implement resilient panel-first lifecycle

**Files:**
- Modify: `src/components/MeetingStage.vue`
- Test: `scripts/meeting-minutes-transcription.test.mjs`, `tests/meeting-minutes-panel.test.cjs`

**Interfaces:**
- Consumes Task 1 assertions.
- Produces internal transcription lifecycle state (`idle`/`starting`/`active`/`error` or equivalent), retryable startup path, and safe stop behavior; no new public API.

- [ ] **Step 1: Update `openMinutesPanel()`** to retain current host/meeting guard and disclosure ordering, set `minutesPanelOpen` before waiting on startup, and distinguish disclosure failure from transcription failure.
- [ ] **Step 2: Add retry-safe startup handling** so concurrent attempts are rejected, a failed startup can be retried without repeating disclosure, and stale connection/generation results cannot change current UI state.
- [ ] **Step 3: Render pending/active/error state in the panel** with an explicit retry action on startup failure; do not represent failure as active or require a non-empty transcript for the panel contents to render.
- [ ] **Step 4: Correct Jitsi command arguments** using the documented transcription option for start and `stopRecording` mode/transcription arguments for stop; keep bounded ON/OFF confirmation and truthful stop error state.
- [ ] **Step 5: Run focused regression tests**

Run: `node --test scripts/meeting-minutes-transcription.test.mjs tests/meeting-minutes-panel.test.cjs`
Expected: PASS.

### Task 3: Full verification and production-scope check

**Files:**
- Verify only; no additional files expected.

- [ ] **Step 1: Run the full project test suite**

Run: `npm test`
Expected: all regression tests pass.

- [ ] **Step 2: Run production build/typecheck**

Run: `npm run build`
Expected: Vue/TypeScript check and Vite build pass.

- [ ] **Step 3: Check patch hygiene and scope**

Run: `git diff --check` and `git status --short`
Expected: no whitespace errors; only intended local Web source/tests/docs changed. No remote operation or deployment performed.
