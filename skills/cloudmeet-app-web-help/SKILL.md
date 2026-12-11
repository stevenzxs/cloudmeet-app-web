---
name: cloudmeet-app-web-help
description: Use whenever the user invokes this skill or asks to build, release, publish, check, or deploy CloudMeet App Web. If they do not explicitly limit the request to checking status or deploying a named existing version, default to starting the version-allocation → build → GitHub Release workflow, monitor it to completion, then ask whether they want deployment.
---

# CloudMeet App Web Release and Deployment

## Scope

- Repository: `stevenzxs/jitsi-meet-web` (local project directory: `cloudmeet-app-web`).
- Workflow: `.github/workflows/release-app-web.yml`.
- Release assets: `cloudmeet-app-web-<version>.tar.gz` containing built static `dist` files only, and a matching `.tar.gz.sha256` checksum sidecar.
- The same workflow publishes a reusable GHCR image from the allocated commit using the runtime-config-capable root `Dockerfile`, for `linux/amd64` and `linux/arm64`. It uses no deployment-specific build args. Image tags are `ghcr.io/stevenzxs/jitsi-meet-web:<version>` and `:v<version>`; the immutable image digest is included in the Release notes and Actions summary. For Compose deployments, use the verified immutable reference `ghcr.io/stevenzxs/jitsi-meet-web@sha256:<digest>`; a version tag alone is not an acceptable deployment pin.
- Configure the image at container runtime, not during image build. The entrypoint writes runtime configuration from all five supported variables: `VITE_JITSI_SERVER`, `VITE_API_BASE_URL`, `VITE_API_PREFIX`, `VITE_PREJOIN_ENABLED`, and `VITE_DESKTOP_PROTOCOL`. Supply them through deployment environment configuration (or an environment file/secret manager as appropriate); do not bake deployment values or secrets into the image. The frontend's current defaults apply where runtime values are omitted.
- The workflow allocates the next numeric version from `deploy/version-ledger.json`, commits/pushes it, builds the allocated commit in GitHub Actions, and creates a GitHub Release. Normal deployment reuses that exact release asset; do not rebuild locally.
- The release workflow does not deploy. A release is not authorization to change a server.

## Release workflow

### Default behavior when invoked

Treat an invocation of this skill by name, or a general request to release/publish/build a Web release, as authorization to run the release workflow. Do not begin by asking whether the user wants a release, status check, or deployment. The normal sequence is:

1. Allocate the next version through the workflow.
2. Build and publish the Release archive/checksum and multi-platform GHCR image using that allocated commit.
3. Wait for and inspect the exact Actions run until all jobs reach a terminal state.
4. If successful, report the version, asset, and Release URL; only then ask whether the user wants deployment.

This authorization covers the workflow's documented version-ledger commit/push and GitHub Release creation. It does **not** authorize remote server changes.

Honor explicit narrower requests: for “check status” only, inspect the requested run without starting a new one; for deployment of a named already-published version, follow the deployment section without creating a new release. If the user explicitly asks to deploy a new release, complete and verify the release first, then gather and confirm deployment target details.

1. When workflow availability is unknown, use GitHub Actions MCP to list workflows for `stevenzxs/jitsi-meet-web` and verify `release-app-web.yml` is active.
2. Trigger exactly once with `tools["github-actions"].trigger_workflow({ owner: "stevenzxs", repo: "jitsi-meet-web", workflow_id: "release-app-web.yml", ref: "main" })`; do not substitute a branch or dispatch a duplicate run.
3. Record the returned run ID and URL. Monitor that exact run via `tools["github-actions"].get_run({ owner: "stevenzxs", repo: "jitsi-meet-web", run_id })` until terminal. Dispatch acceptance, allocation success, or build success alone does not establish release success; all jobs including `publish-release` must succeed.
4. On success, report the immutable version, both archive assets, GHCR version tag(s) and digest, and Release/run URLs. Do not deploy unless the user explicitly asks.
5. On failure, report the failed job and error details. The allocation job may already have committed and pushed the version, so never automatically retry or claim the version was not consumed.

## Explicit deployment via ssh-mcp-server only

Use this section only after the user explicitly requests deployment. Never infer deployment authorization from a successful release or from the user asking to publish.

1. If the user has not named an SSH profile, call `ssh_monitor` with `action: "list"`; show available profile names and ask the user to choose. Do not guess a profile from host similarity or historical docs.
2. For the selected profile, call `ssh_monitor` with `action: "test"` before any other remote operation. Continue only when state is `ready`; stop on `limited`, `no-route`, or `rejected`.
3. Verify the requested version's GitHub Release and both exact assets exist: `cloudmeet-app-web-<version>.tar.gz` and `cloudmeet-app-web-<version>.tar.gz.sha256`. Download both from that same Release. Read the expected SHA-256 from the sidecar and compute the local archive digest with a trusted local SHA-256 utility (`sha256sum` or `Get-FileHash -Algorithm SHA256`); stop unless the values match. Do not rebuild `dist`.
4. Identify and present the exact profile/host, install or release directory, remote compose files and project name, Web service, archive version/source, and update/verification commands. For a Compose image deployment, obtain the digest from that version's Release notes or Actions summary and confirm the exact `@sha256:` reference before proposing the change; if the digest or deployment layout cannot be confirmed, stop and ask. Historical `deploy/DOCKER_DEPLOY.md` describes a low-memory static update using `docker compose -p jitsi-app -f docker-compose.yml -f docker-compose.prebuilt.yml up -d --no-build --no-deps web`, but its compose file and dated release directory may not match the target. Do not assume that target or path is current. Ask the user to confirm all target details before mutation.
5. Use the dedicated `ssh_upload` MCP tool to transfer the verified Release archive. Verify the remote archive exists, then use `ssh_exec` to compute its SHA-256 and compare it to the Release sidecar digest. Stop on mismatch or if remote digest verification is unavailable; do not extract an unverified archive.
6. Use `ssh_exec` for short commands, or `ssh_exec` with `detach: true` for slower operations followed by `ssh_job_status` / `ssh_job_output`. For a static-asset deployment, extract only the verified asset into the user-confirmed release directory and use the confirmed prebuilt/`--no-build` process. For a Compose image deployment, update only the confirmed service to the verified `image@sha256:<digest>` reference, then recreate only that service; do not substitute a tag or use a temporary override to bypass the confirmed Compose configuration. Do not overwrite `.env`, secrets, API data, compose configuration, or unrelated services unless the user explicitly confirms that exact configuration change. Do not use local `ssh`, `scp`, shell SSH clients, or deployment scripts that connect remotely.
7. Verify the confirmed Web service with `ssh_service_status` and an appropriate HTTP health/page check using the approved SSH-MCP path. Report version, target profile/host, service status, and verification evidence. Never claim success if remote status could not be verified.

## Safety boundaries

- No automatic deployment after release; no automatic duplicate release dispatch after failure.
- No remote mutation before the user explicitly confirms profile, host, target directory, compose/service update procedure, and version.
- A non-ready SSH test, failed upload, failed extraction/update/restart, or unverifiable service is a stop condition. Report the partial outcome; do not silently retry or choose another server.
- Keep the GitHub Release archive limited to static build output. Runtime configuration, `.env`, source files, `node_modules`, database data, and secrets remain external; the GHCR image is deployment-neutral and receives the five VITE values only at runtime.
