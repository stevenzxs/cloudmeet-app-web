# CloudMeet App Web Release and Deployment Design

## Intent

Provide a repeatable release flow for `cloudmeet-app-web`: GitHub Actions allocates an incrementing version, builds the Web application, and publishes a deployable archive. The same archive is used for any later deployment, avoiding a second local build.

## Goals

- Keep a validated numeric `major.minor.patch` version ledger and increment it once per release run.
- Commit and push the allocated version before building; serialize release runs to avoid duplicate allocations.
- Build `dist` in GitHub Actions and attach a versioned archive containing the deployable static assets to the GitHub Release.
- Add `cloudmeet-app-web-help` to the repository `skills` directory. It triggers and monitors a release exactly once, then supports deployment only on explicit user request.
- Allow deployment through `ssh-mcp-server` using the exact Release archive, with target confirmation and post-deploy verification.

## Non-goals and safety boundaries

- No local rebuild as part of the normal release/deploy path; build once in Actions.
- No automatic deployment after a successful release.
- No secrets, `.env`, source tree, `node_modules`, or unrelated runtime configuration in the release archive.
- No local SSH/SCP or shell-based remote access. Remote deployment uses `ssh-mcp-server` only.
- No modifications to the existing user-edited `AGENTS.md`.

## Approaches

1. **Actions build/release; MCP deploys the exact asset (recommended).** Version allocation, build, and Release are one serialized Actions run. The help skill reports the immutable version and can deploy that same archive only after the user requests it and confirms the SSH profile, host, install path, and service/update procedure. This avoids rebuilding and keeps deployment gated.
2. **Local version allocation/build then upload.** Rejected because release and allocation can become detached, local outputs may differ from the published artifact, and it contradicts the existing low-memory server/local-build constraints.

## Proposed files and behavior

- `deploy/version-ledger.cjs`, tests, and `deploy/version-ledger.json`: adapt the Jicofo numeric version allocator with schema validation, atomic write, run metadata, and safe overflow handling.
- `.github/workflows/release-app-web.yml`: manual main-only serialized workflow; allocate and commit/push the version, checkout the allocated commit, run the project verification/build, archive only `dist`, then create a version-tagged GitHub Release with that archive.
- `skills/cloudmeet-app-web-help/SKILL.md`: release workflow verification/dispatch/monitoring; release result reporting; optional deployment via `ssh-mcp-server`, requiring explicit user intent, profile selection, connectivity test, exact target details and confirmation, verified asset transfer, safe extraction/update, and service/HTTP verification.
- Tests for allocator edge cases and workflow/skill release invariants.

## Decisions left to implementation

- Use the existing Web deployment documentation to identify the precise remote update mechanism. If it does not specify a safe, verifiable service operation, stop before mutation and ask rather than infer it.
- Keep the release archive layout simple and versioned (for example `cloudmeet-app-web-<version>.tar.gz`, containing `dist/` contents only); validate its contents before release and deployment.
