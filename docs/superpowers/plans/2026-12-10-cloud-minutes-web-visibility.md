# Cloud Minutes Web Visibility Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Make cloud-minutes controls available to verified moderators in both `web` and `desktop` meeting modes without broadening recording or polling controls.

**Architecture:** Keep `hostMediaControlsVisible` as the existing desktop-only gate for recording and polling. Add a separate computed visibility state for minutes that permits web/desktop modes while preserving joined-session, live moderator verification, and Jitsi API requirements; use it consistently for minutes button, panel, watchers, and actions.

**Tech Stack:** Vue 3 Composition API, TypeScript, Vue SFC templates, Node.js built-in test runner, Vite/vue-tsc.

**Spec:** `docs/superpowers/specs/2026-12-10-cloud-minutes-web-visibility-design.md`

## Global Constraints

- Minutes button, panel, refresh, disclosure state, and summary toggle work in `web` and `desktop` modes.
- Access still requires a joined meeting, a live Jitsi connection, and a confirmed local moderator role; retain existing hostKey/API authorization.
- Recording, polling, and other host media controls remain Desktop-only.
- Do not change meeting creation, routing, host-token issuance, or guest permissions.

## Review Focus

- A web guest or non-moderator must never see or open minutes; test web moderator versus non-moderator gating.
- A stale moderator role during disconnect/leaving must not keep minutes visible; test that minutes gate uses the same verified session checks and joined state.
- Allowing web minutes must not expose recording/polling; test their bindings remain on the desktop-only computed gate.
- Demotion must close an already-open minutes panel and prevent panel actions; test watcher and action guards use the minutes gate.
- Desktop behavior must remain unchanged; test both modes against the distinct gates and toolbar props.

---

### Task 1: Split cloud-minutes visibility from desktop media controls

**Files:**
- Modify: `src/components/MeetingStage.vue:533-545,548-610,4280-4300`
- Modify: `tests/meeting-minutes-panel.test.cjs:19-23`

**Interfaces:**
- Consumes: `props.mode`, `status`, `localModerator`, `jitsiApi`, and existing `getJoinedModeratorConference` checks.
- Produces: `minutesControlsVisible`, a computed boolean permitting `props.mode === 'web' || props.mode === 'desktop'` only when joined, locally moderator, and a Jitsi API exists; `hostMediaControlsVisible` remains desktop-only.

- [ ] **Step 1: Add failing static regression tests**

In `tests/meeting-minutes-panel.test.cjs`, update the panel-gating assertion to require `:minutes-visible="minutesControlsVisible"` and `v-if="minutesPanelOpen && minutesControlsVisible"`. Add assertions that `hostMediaControlsVisible` remains the source for recording and polling props, and that the minutes computed condition allows both web and desktop modes while requiring joined/localModerator/Jitsi API.

- [ ] **Step 2: Run the focused test and verify it fails**

Run: `node --test tests/meeting-minutes-panel.test.cjs`
Expected: FAIL because minutes currently uses `hostMediaControlsVisible` and there is no `minutesControlsVisible` computed value.

- [ ] **Step 3: Implement the separate minutes gate**

In `src/components/MeetingStage.vue`, add `minutesControlsVisible` adjacent to `hostMediaControlsVisible`, requiring `props.mode` to be `web` or `desktop`, `status.value === 'joined'`, `localModerator.value`, and `Boolean(jitsiApi.value)`. Preserve the existing desktop-only computed unchanged.

Replace minutes-specific checks in the visibility watcher, `refreshMinutes`, `confirmMeetingDisclosure`, `toggleMinutesSummary`, and `toggleMinutesPanel` to use `minutesControlsVisible`. Bind `minutes-visible` and the minutes panel `v-if` to this new computed. Do not change recording/polling props or `canUseHostMediaControls`.

- [ ] **Step 4: Run focused tests**

Run: `node --test tests/meeting-minutes-panel.test.cjs tests/meeting-minutes-api.test.cjs`
Expected: PASS, including assertions that minutes can be visible in web/desktop and recording/polling stay desktop-only.

- [ ] **Step 5: Run full validation**

Run: `npm run verify`
Expected: build, regression suite, and webview syntax checks all exit successfully.

- [ ] **Step 6: Review the diff**

Run: `git diff --check` and inspect `git diff -- src/components/MeetingStage.vue tests/meeting-minutes-panel.test.cjs`.
Expected: only the minutes visibility/action gate and its regression assertions change; no route, token, API, recording, or polling behavior changes.

## Self-Review

- Spec coverage: Task 1 covers cross-mode button/panel access, authenticated moderator gating, action guards, demotion closure, and keeping recording/polling desktop-only.
- Step scan: each step has one measurable result; the implementation scope and exact computed name are defined.
- Type consistency: `minutesControlsVisible` is a Vue computed boolean and is used as a template ref binding and `.value` in script logic.
- Review focus tests: all five failure modes are pinned in the focused panel test; API behavior remains covered by `meeting-minutes-api.test.cjs`.
- Proportion: one implementation task matches the narrow one-component behavior change.
