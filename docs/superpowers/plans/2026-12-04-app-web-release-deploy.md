# CloudMeet App Web Release and Deployment Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Add a serialized GitHub Actions release that allocates numeric versions, builds and publishes one deployable Web archive, plus a help skill for release and explicit SSH-MCP deployment.

**Architecture:** `deploy/version-ledger.cjs` owns validated atomic version allocation; a manual main-only workflow calls it, commits/pushes the allocated ledger, builds the checked-out commit, packages only `dist`, and creates the GitHub Release. The repository skill triggers/monitors that workflow and deploys the same Release asset only after explicit user intent, target confirmation, and SSH-MCP verification.

**Tech Stack:** Node.js built-in test runner, GitHub Actions, npm/Vite, tar.gz, repository Markdown skill, `ssh-mcp-server` MCP tools.

**Spec:** `docs/superpowers/specs/2026-12-04-app-web-release-deploy-design.md`

## Global Constraints

- Do not change the user-edited `AGENTS.md`.
- Allocate and commit/push a validated numeric `major.minor.patch` version once per serialized release run.
- Build `dist` in GitHub Actions and publish one versioned archive containing deployable static assets only.
- Do not include secrets, `.env`, source, `node_modules`, or unrelated runtime configuration in the archive.
- Do not rebuild locally during normal release/deploy; deployment uses the exact GitHub Release archive.
- Never deploy automatically after release; remote operations use `ssh-mcp-server` only.
- Before remote mutation require explicit deploy request, selected profile, ready connection test, exact target details, and user confirmation; verify transfer and service/HTTP health.

## Review Focus

- Malformed/unsupported ledger and unsafe numeric version components must fail without changing the ledger (Task 1 tests).
- Concurrent or repeated release runs must be serialized, and the build must use the allocated commit (Task 2 tests).
- Release archive must contain `dist` output only and must not include configuration or source (Task 2 tests).
- Deployment must stop before mutation when the archive/target/confirmation is missing, and must not use local SSH (Task 3 tests and skill contract checks).
- Skill must not claim release/deploy success before the exact run or remote service state is verified (Task 3 contract checks).

---

### Task 1: Version ledger allocator

**Files:**
- Create: `deploy/version-ledger.cjs`
- Create: `deploy/version-ledger.test.cjs`
- Create: `deploy/version-ledger.json`

**Interfaces:**
- Produce `parseVersion(version)`, `nextVersion(version)`, and async `allocate({ ledgerPath, runId, now })`, following Jicofo behavior and schema `{ schemaVersion: 1, lastVersion, lastAllocation }`.
- CLI: `node deploy/version-ledger.cjs --ledger=PATH --run-id=ID --output=PATH`; print JSON result and write result JSON to output.

- [ ] Add tests for patch/minor/major carry, malformed and unsafe versions, overflow, successful metadata persistence, same-run replay idempotency, unsupported schema and malformed JSON preserving original bytes.
- [ ] Run `node --test deploy/version-ledger.test.cjs`; confirm expected failures before implementation.
- [ ] Implement validated allocation with exclusive temporary file and atomic rename; initialize ledger at `0.0.0` with null allocation.
- [ ] Run `node --test deploy/version-ledger.test.cjs`; confirm all pass.

### Task 2: Release workflow and regression contract

**Files:**
- Create: `.github/workflows/release-app-web.yml`
- Create: `deploy/workflow.test.cjs`
- Modify: `scripts/run-regression.cjs` (discover the new `deploy` contract tests)

**Interfaces:**
- Workflow name `Release CloudMeet App Web`; manual `workflow_dispatch`, main-only, concurrency group `app-web-release`, `cancel-in-progress: false`.
- Jobs: allocate/commit ledger → build archive from that allocated commit → publish GitHub Release.
- Asset: `cloudmeet-app-web-${VERSION}.tar.gz`, containing the contents of `dist` only.

- [ ] Add workflow contract tests asserting manual/main-only/serialized workflow, allocator invocation, ledger commit+push before build, allocated SHA checkout, test/build, dist-only archive, SHA-256 sidecar, artifact handoff, Release creation, and absence of deployment/SSH commands.
- [ ] Run `node --test deploy/workflow.test.cjs`; confirm failure before workflow implementation.
- [ ] Implement workflow with `contents: write`, Node setup as needed, `npm ci`, `npm run verify`, tar listing/contents validation, artifact upload/download, and `gh release create` from a checked-out repository at allocated SHA.
- [ ] Run workflow contract test and existing `npm test`.

### Task 3: Help skill and guarded deployment handoff

**Files:**
- Create: `skills/cloudmeet-app-web-help/SKILL.md`
- Create: `deploy/cloudmeet-app-web-deploy.test.cjs` (skill/workflow procedure contract tests)

**Interfaces:**
- Skill triggers on app-web release, release status, or explicit deployment requests.
- Deployment capability uses the published archive and `ssh-mcp-server` tool-specific operations only; no local SSH/SCP, no local rebuild.

- [ ] Add contract tests that require exact-release archive and sidecar usage, local and remote digest comparison, no automatic deploy, explicit profile selection and ready test, exact target confirmation, verified upload, extraction/update, and post-deploy verification.
- [ ] Run focused test to demonstrate missing skill guardrails.
- [ ] Write SKILL.md with separate release and deployment gates, exact tool sequence/stop conditions, failure reporting, and the documented low-memory/static Web update constraint.
- [ ] Run focused contract tests and `npm test`.

### Task 4: End-to-end repository verification

**Files:**
- Review all files created in Tasks 1–3; no additional files unless a verification failure demonstrates necessity.

- [ ] Run `npm run verify` (includes test suite, production build and WebView syntax validation); if unrelated existing tests fail, preserve their exact names/results and run build and syntax validation separately.
- [ ] Run `git diff --check`; inspect changed-file list and ensure `AGENTS.md` is untouched.
- [ ] Report checks, resulting version-ledger baseline, workflow/skill paths, and any constraints that require user input before deployment.
