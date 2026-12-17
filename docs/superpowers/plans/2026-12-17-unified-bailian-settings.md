# Unified Bailian Settings Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Put Bailian ASR, Qwen minutes, and meeting-service selection behind one settings card and one atomic save action.

**Architecture:** Keep the existing `asr`, `minutes`, and `service-plan` storage namespaces and current runtime readers. There is one global AI/meeting-minutes configuration shared by all meetings. Add one API application-service operation that validates the complete request and updates all relevant values transactionally. If any meeting is running, reject every AI configuration write or delete across all three namespaces; unified save must fail as a whole. Retain database-level race protection for all three namespaces. The UI sends one request and removes duplicate editable controls from the two provider cards.

**Tech Stack:** Vue 3 + TypeScript + Vite; Spring Boot/Java; PostgreSQL/JDBC; existing Node and Maven test suites.

**Spec:** `docs/superpowers/specs/2026-12-17-unified-bailian-settings-design.md`

**User-approved UI decisions:** Remove the “清除管理后台覆盖” button/action from the meeting-service-plan card; reverting the service-plan override to Compose defaults is not a required product capability. Rename “保存服务方案” to “保存方案”. Remove the now-unused frontend handler/client method, but retain the backend DELETE endpoint for compatibility unless a separate API-removal scope is approved. Do not remove ASR/minutes override-clearing behavior.

**Ruling:** Keep the ASR/minutes “清除管理后台覆盖” buttons as explicit destructive controls; only move their editable fields and save action into the unified service-plan form. This follows the user's explicit request to remove the service-plan clear button only and preserve ASR/minutes clear behavior. Cost if wrong: configuration clear controls remain visible outside the unified editor.

## Global Constraints

- Do not return ASR or minutes API keys from admin GET; preserve write-only secret behavior.
- Do not expose, store, return, or fetch meeting-management `DIRECT_TOKEN` through the admin UI/API.
- Preserve existing effective-setting runtime paths: Jigasi fetches ASR config per new transcription session; API minutes provider reads effective minutes settings dynamically.
- A single save is all-or-nothing across `asr`, `minutes`, and `service-plan` settings.
- While any video meeting is running, every AI configuration create/update/delete is rejected, including ASR, minutes and service-plan settings.
- Unified save is atomic: meeting-state rejection or any validation/persistence failure leaves all three namespaces unchanged.
- Database-level race protection applies to all three namespaces so a meeting starting concurrently with a write cannot observe a partial/inconsistent configuration transition.
- Do not build, publish, deploy, or change production configuration as part of this plan.

## Review Focus

1. Blank/omitted secrets preserve existing keys and no GET response reveals them; cover with API contract tests.
2. A valid multi-provider update is fully committed or fully rolled back on validation/database failure or running-meeting rejection; cover with service/persistence integration tests.
3. Any running meeting blocks changes to each namespace, including a meeting-start race; cover with database concurrency/trigger tests. Verify all values remain unchanged after each rejected request.
4. Switching BAILIAN ↔ MEETING_MANAGEMENT keeps inactive form values safe and submits one complete request; cover with UI and API tests.
5. Old individual endpoints remain compatible but all ASR/minutes/service-plan PUT/DELETE operations are rejected while a meeting is running; cover with contract tests for each namespace.

---

## File Map

- `cloudmeet-app-web/src/api/adminAiSettingsApi.ts`: add the typed unified update payload and client method.
- `cloudmeet-app-web/src/views/admin/AdminSettingsView.vue`: move editable ASR/minutes controls into the service-plan card; replace first two cards' forms with read-only status; submit once.
- `cloudmeet-app-web/tests/admin-ai-settings-service-plan.test.cjs` and a focused UI behavior test: assert field placement, one unified save, secret handling copy, and error/loading behavior.
- `cloudmeet-app-web/tests/admin-ai-settings-service-plan.test.cjs`: assert the service-plan card exposes “保存方案” and no clear button/handler, while ASR/minutes card clear actions remain unaffected.
- `cloudmeet-api/src/main/java/com/jitsimeet/api/admin/dto/`: add a unified update DTO without any token property.
- `cloudmeet-api/src/main/java/com/jitsimeet/api/admin/AdminAiSettingsController.java`: add the unified PUT route while retaining existing routes.
- `cloudmeet-api/src/main/java/com/jitsimeet/api/admin/AiProviderSettingsService.java`: validate once and update all namespaces in one `@Transactional` operation; retain blank-secret preservation and existing effective readers.
- `cloudmeet-api/src/main/resources/db/migration/`: add the next migration after V13 to protect all three namespaces against running-meeting changes with race-safe locking; preserve V13 history.
- `cloudmeet-api/src/test/java/com/jitsimeet/api/admin/AiProviderSettingsContractTest.java` and `AiProviderSettingsPersistenceTest.java`: contract, persistence, secret, rollback and concurrency coverage.
- `cloudmeet-jigasi/src/test/java/org/jitsi/jigasi/transcription/AsrConfigClientTest.java`: verify unified-saved ASR values remain consumable through the unchanged internal contract; production Jigasi code should only change if tests prove a gap.
- `cloudmeet-api/src/test/java/com/jitsimeet/api/transcript/`: add/extend dynamic minutes provider tests proving the next API operation sees unified-saved configuration.

## Task 1: Pin unified UI contract with failing tests

**Files:**
- Modify: `cloudmeet-app-web/tests/admin-ai-settings-service-plan.test.cjs`
- Create or modify: focused admin settings component test using the repository's existing Vue test setup (inspect package scripts/dependencies first; do not add a new test framework).

**Interfaces:**
- Consumes: existing UI state and API client.
- Produces: tests that specify one unified save call with `plan`, ASR fields, minutes fields and optional meeting-management URLs; asserts the old provider cards have no editable controls or independent save buttons.

- [x] **Step 1: Add failing tests** for the unified single-save UI contract.
- [x] **Step 2: Run focused tests** and verify they fail because the UI still has separate provider forms and save actions.

## Task 2: Define and test API unified request contract

**Files:**
- Create: `cloudmeet-api/src/main/java/com/jitsimeet/api/admin/dto/UnifiedAiSettingsUpdate.java`
- Modify: `cloudmeet-api/src/main/java/com/jitsimeet/api/admin/AdminAiSettingsController.java`
- Test: `cloudmeet-api/src/test/java/com/jitsimeet/api/admin/AiProviderSettingsContractTest.java`

**Interfaces:**
- Request properties: `plan`, `asrApiKey`, `asrWorkspaceId`, `asrModel`, `minutesApiKey`, `minutesEndpoint`, `minutesModel`, `asrWebSocketUrl`, `summaryUrl`, `minutesUrl`.
- Route: `PUT /admin/system/ai-settings/unified`.
- No request/response property named `directToken`; GET contract remains unchanged and secret-free.

- [x] **Step 1: Add failing contract tests** for admin authorization, combined payload, and running-meeting conflict.
- [x] **Step 2: Run the focused Maven test** and verify the route/DTO behavior is absent.
- [x] **Step 3: Add the DTO and controller endpoint** delegating to `saveUnifiedSettings(UnifiedAiSettingsUpdate request)`.
- [x] **Step 4: Run `mvn -Dtest=AiProviderSettingsContractTest test`**; contract tests pass.

## Task 3: Implement atomic API persistence and running-meeting guard

**Files:**
- Modify: `cloudmeet-api/src/main/java/com/jitsimeet/api/admin/AiProviderSettingsService.java`
- Modify: `cloudmeet-api/src/main/java/com/jitsimeet/api/admin/AiProviderSettingsRepository.java` only if required for a transaction-scoped meeting lock.
- Create: next migration after `V13__admin_meeting_service_plan.sql`.
- Test: `AiProviderSettingsPersistenceTest.java`, `AiProviderSettingsContractTest.java`.

**Interfaces:**
- Produces: `public void saveUnifiedSettings(UnifiedAiSettingsUpdate request)`.
- Uses existing key namespaces and keys: `asr` (`apiKey`, `workspaceId`, `model`), `minutes` (`apiKey`, `endpoint`, `model`), `service-plan` (`plan`, `asrWebSocketUrl`, `summaryUrl`, `minutesUrl`).

- [x] **Step 1: Add tests** for combined writes, blank-secret preservation, invalid input, rollback and running-meeting rejection.
- [x] **Step 2: Add tests** for DB guards and transaction lock/check coordination.
- [x] **Step 3: Implement unified validation and transactional writes**; retain existing GET DTOs and provider readers.
- [x] **Step 4: Add V14 migration** to replace and reattach the trigger for all AI providers.
- [x] **Step 5: Run focused contract and persistence tests**; both suites pass.

## Task 4: Prove runtime consumption remains correct

**Files:**
- Test: `cloudmeet-jigasi/src/test/java/org/jitsi/jigasi/transcription/AsrConfigClientTest.java`
- Test: `cloudmeet-api/src/test/java/com/jitsimeet/api/transcript/` targeted dynamic minutes-provider test.
- Modify production runtime files only if a test demonstrates a concrete gap.

**Interfaces:**
- ASR remains served through `GET /internal/jigasi/v1/asr-config` with `servicePlan`, enabled state, API key, Workspace ID and model for BAILIAN; no minutes secret is sent to Jigasi.
- Minutes continue through `AiProviderSettingsService.getEffectiveMinutes(...)` and `BailianMinutesClient` dynamic supplier.

- [x] **Step 1: Add API runtime-reader tests** proving ASR and minutes readers consume saved values.
- [x] **Step 2: Run focused Jigasi and API transcript tests**; Jigasi `AsrConfigClientTest` passed (2), API `BailianMinutesClientTest` passed (6). No runtime mismatch observed.

## Task 5: Migrate UI to the unified save flow

**Files:**
- Modify: `cloudmeet-app-web/src/api/adminAiSettingsApi.ts`
- Modify: `cloudmeet-app-web/src/views/admin/AdminSettingsView.vue`
- Test: focused admin settings UI tests from Task 1.

**Interfaces:**
- Add `UnifiedAiSettingsUpdate` matching Task 2 and `adminAiSettingsApi.saveUnified(value): Promise<void>` targeting `/admin/system/ai-settings/unified`.
- UI keeps secret inputs empty on load; the save payload sends `undefined`/omits blank keys so backend preserves current keys.

- [x] **Step 1: Implement the typed API method** targeting the unified route.
- [x] **Step 2: Move editable ASR and minutes fields** into the common service-plan card.
- [x] **Step 3: Replace ASR/minutes forms** with status summaries; retain explicit clear actions.
- [x] **Step 4: Replace separate submit handlers** with one unified save/reload flow.
- [x] **Step 5: Run focused UI tests and production build**; tests, typecheck and build pass.
- [x] **Step 6: Apply the approved service-plan actions**; label updated and clear action removed.

## Task 6: End-to-end verification and handoff

- [x] **Step 1: Run App Web tests and production build.** Full regression: 321 tests pass; build passes.
- [x] **Step 2: Run API contract/persistence/transcript tests and Jigasi ASR config tests.** Focused API suites passed (26); Jigasi passed (2). A full API `mvn test` run is underway; an earlier attempt exceeded its 240-second tool timeout during PostgreSQL integration setup, without a reported assertion failure.
- [x] **Step 3: Run `git diff --check`; inspect all three repository statuses/diffs.** No unrelated or Pencil files changed; diff checks are clean (only Windows line-ending warnings in Web).
- [ ] **Step 4: Report final request shape, runtime effect timing, migration/rollback notes, and confirm that no release/deployment occurred.**

## Plan self-review

- Spec coverage: unified form, atomic request, secrets, running-meeting exclusion, runtime ASR/minutes readers, legacy route compatibility, tests and no deployment all map to tasks above.
- No new config table is introduced; existing provider namespace remains source of truth.
- DB-level lock/trigger is included because service-only `hasRunningMeeting()` is race-prone and V13 guards only service-plan writes.
- Review focus cases are assigned to Tasks 2–4. Running-meeting restrictions cover all global AI configuration writes and deletes because all meetings share one configuration.
- The user-approved service-plan UI has no clear-override action; saving remains the only service-plan write action exposed in this card. The backend DELETE route is retained for compatibility and is not called by the UI.
