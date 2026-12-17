# Admin Settings Service Plan UI Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Implement in App Web the “会议纪要服务方案” card already present in the updated Pencil design, connecting only fields supported by the existing API contract and adding narrowly scoped API work only if a field is proven unsupported.

**Architecture:** Treat the existing `.pen` frame as the UI source of truth; do not edit it. First map each visible field/action to the current admin API and runtime behavior. Preserve the existing appearance, Bailian ASR, and Qwen summary cards. Implement the card against existing endpoints where possible; if a required design field has no API support, stop at that specific gap and obtain scope approval before adding a backend contract.

**Tech Stack:** Vue 3 + TypeScript + existing Nuxt UI patterns; Spring Boot/Java and PostgreSQL only if a required API gap is confirmed; current repository test tooling.

**Spec:** `docs/design/admin-console-design.pen` (current modified design; read/inspect via Pencil MCP only), `D:/code/jitsi/ui/docs/superpowers/specs/2026-12-15-admin-bailian-settings-design.md`, and existing API implementation under `D:/code/jitsi/cloudmeet-api/src/main/java/com/jitsimeet/api/admin/`.

## Global Constraints

- Implement the already-designed service-plan card; do not add another card to or modify the Pencil design.
- Keep existing theme, Bailian ASR, and Qwen summary cards and their current contracts intact.
- Do not add, display, store, return, or fetch the meeting-management `DIRECT_TOKEN` in the admin UI/API contract.
- Existing API contract is authoritative for supported fields: `GET /admin/system/ai-settings`, `PUT|DELETE /admin/system/ai-settings/asr`, `PUT|DELETE /admin/system/ai-settings/minutes`, and internal `GET /internal/jigasi/v1/asr-config`.
- Do not infer that a visible design field is API-supported merely because it exists in Compose/Jigasi runtime configuration; prove the read/write path before implementation.
- No unapproved plan-snapshot architecture, runtime-provider redesign, release, deployment, or production configuration change.
- Preserve the pre-existing uncommitted change to `docs/design/admin-console-design.pen` exactly.

## Review Focus

1. **Unsupported design fields** — any field absent from admin GET/PUT/DELETE is reported as an explicit contract gap; tests must not pretend a local-only edit was persisted.
2. **Secret write-only behavior** — GET never returns ASR or summary keys, blank inputs preserve them, clear actions remain explicit; pin with UI and existing API contract tests.
3. **Scheme selection semantics** — the visible selection must not claim to switch running/new meetings unless a backend consumer persists and reads that selection; pin by verifying supported API/runtime contract and UI copy.
4. **Partial save failure** — distinguish saved values from unsupported/unpersisted values; pin with API failure UI tests.
5. **No direct token** — assert the service-plan UI/API payload has no `directToken` field or value.

---

## File Map

- `cloudmeet-app-web/src/api/adminAiSettingsApi.ts`: current typed ASR/minutes admin API client; extend only for an existing verified endpoint or after a separately approved backend contract.
- `cloudmeet-app-web/src/views/admin/AdminSettingsView.vue`: current settings page; implement the design card using only verified API behavior.
- `cloudmeet-app-web` settings UI tests: assert supported fields, persistence and accurate unavailable/disabled behavior.
- `cloudmeet-api/src/main/java/com/jitsimeet/api/admin/` and its tests: touch only if field-by-field contract comparison proves a required design control lacks an API, and only after the gap plan is approved.
- `cloudmeet-api/src/main/resources/db/migration/`: add a migration only if approved missing persisted state is required; first confirm latest migration number and rollback compatibility.
- `cloudmeet-jigasi`: no changes unless the verified API contract requires runtime behavior that existing Jigasi cannot consume; not presumed in this UI implementation.

## Task 1: Complete a design-field to API-contract matrix

**Files:** No files modified. Use Pencil MCP to inspect the already-open design frame and read-only source inspection in API/Jigasi.

**Produces:** A field/action matrix in the plan execution notes with columns: design label, current API property/route, runtime consumer, supported (yes/no), and UI behavior. Include plan selector, Bailian fields, meeting-management ASR URL, summary URL, minutes URL, displayed source/status, save action, and token note.

- [ ] **Step 1: Read the settings frame through Pencil MCP** using the known frame ID and MCP’s documented batch-get operation; do not read `.pen` with filesystem tools.
- [ ] **Step 2: Trace each field to API DTO/controller/service and runtime consumer** in `cloudmeet-api` and `cloudmeet-jigasi`; cite exact route/property and whether it is readable/writable.
- [ ] **Step 3: Record the matrix in the implementation handoff** and classify each field as directly implementable, display-only, or unsupported.
- [ ] **Step 4: If any required field is unsupported, stop implementation and present the exact minimal API gap for approval.** Do not build local-only faux persistence or broaden architecture.

## Task 2: Implement the card using only verified existing contracts

**Files:**
- Modify: `cloudmeet-app-web/src/api/adminAiSettingsApi.ts` only as needed for verified existing routes.
- Modify: `cloudmeet-app-web/src/views/admin/AdminSettingsView.vue`.
- Test: existing/repository-equivalent admin settings UI test file.

**Interfaces:** Existing API client contract remains the source for settings. No new endpoint or DTO is invented in this task.

- [ ] **Step 1: Add failing UI tests** for the card layout/content, values populated from supported API fields, accessible scheme selection behavior, save loading/success/error states, no token control, and no false claim that unsupported values were persisted.
- [ ] **Step 2: Run focused UI tests and verify they fail for the missing card/behavior.**
- [ ] **Step 3: Implement the card’s directly supported portions** and preserve existing cards. For any unsupported required field, render the state honestly as unavailable/read-only only if the matrix supports that behavior; do not submit it as saved configuration.
- [ ] **Step 4: Run focused UI tests, typecheck/lint and production build.** Expected: existing cards remain functional and new UI accurately reflects only persisted settings.

## Task 3: Conditional API gap plan (only after Task 1 proves a required gap)

This task is a decision gate, not pre-authorization to modify API/Jigasi.

- [ ] **Step 1: Present exact unsupported fields and explain what behavior cannot be implemented with current contracts.**
- [ ] **Step 2: Obtain user approval of the minimal API/runtime contract extension.**
- [ ] **Step 3: Write a separate backend plan covering DTOs/routes, persistence, consumers, migrations, compatibility, and tests.**
- [ ] **Step 4: Do not implement backend changes until that plan is approved.**

## Task 4: Final verification

- [ ] **Step 1: Run App Web focused tests, `npm run verify` (or repository equivalent), typecheck and production build.**
- [ ] **Step 2: Verify existing API/Jigasi tests and files are unchanged unless a separately approved API plan was executed.**
- [ ] **Step 3: Run `git diff --check`; inspect status/diff and confirm the existing `.pen` change is untouched.**
- [ ] **Step 4: Report implemented fields, unsupported fields, and any approval gate still open; do not claim scheme switching works unless runtime evidence proves it.**

## Plan self-review

- The existing design is implemented in code; the design itself is not extended.
- API capability is checked field-by-field before coding.
- Backend changes are conditional and require explicit approval; no assumed meeting snapshot/runtime redesign is included.
- `DIRECT_TOKEN` is explicitly excluded.
- Pre-existing Pencil modifications are protected.
- No release/deployment is included.
