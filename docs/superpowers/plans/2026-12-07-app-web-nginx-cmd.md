# App Web Nginx CMD Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Publish and deploy an App Web image that remains running by explicitly starting Nginx in the foreground.

**Architecture:** Keep the runtime-config entrypoint and add the standard Nginx foreground command as the image CMD. Verify the image behavior, release using the existing workflow, then update only the confirmed App Web service.

**Tech Stack:** Dockerfile, Node/npm verification scripts, GitHub Actions, GHCR, ssh-mcp-server.

**Spec:** `docs/superpowers/specs/2026-12-07-app-web-nginx-cmd-design.md`

## Global Constraints
- Set exactly `CMD ["nginx", "-g", "daemon off;"]` in the final Nginx image stage.
- Do not change `.env`, secrets, persistent data, or unrelated Compose services on yt-149.
- Release and deploy using the existing App Web workflow and confirmed `yt-149` target only.

## Review Focus
- Empty CMD must no longer cause exit 0: assert Docker image CMD and observe foreground Nginx remains running.
- Runtime config must still be generated: verify existing runtime config regression tests.
- Nginx upstream DNS must be evaluated on `cloudmeet_meet`, not from an isolated container.

---

### Task 1: Restore and verify Nginx foreground command

**Files:**
- Modify: `Dockerfile`
- Test: `runtime-config.test.mjs` (existing coverage)

- [ ] Add `CMD ["nginx", "-g", "daemon off;"]` after the custom ENTRYPOINT in the final stage.
- [ ] Run `npm run verify`; expected all build, regression, and WebView syntax checks pass.
- [ ] Build the image and inspect it; expected entrypoint is `/usr/local/bin/cloudmeet-entrypoint.sh` and CMD is `nginx -g daemon off;`.
- [ ] Run the image on the Compose network; expected it stays running and `nginx -t` passes with `api` resolving.

### Task 2: Publish and deploy the fixed image

**Files:**
- Existing workflow: `.github/workflows/release-app-web.yml`
- Remote: `/home/cloudmeet/compose.yaml` (only `cloudmeet-app-web` image reference)

- [ ] Trigger the existing release workflow exactly once and monitor to terminal success; capture version and immutable image digest.
- [ ] Confirm profile `yt-149` is ready and the current host/service still match the confirmed target.
- [ ] Back up Compose file, update only `cloudmeet-app-web` to the published digest, pull, then run `docker compose -p cloudmeet -f /home/cloudmeet/compose.yaml up -d --no-deps cloudmeet-app-web`.
- [ ] Verify container is stable, `/healthz` succeeds, `/cm/` responds, runtime-config exists, and no unrelated service was recreated.
