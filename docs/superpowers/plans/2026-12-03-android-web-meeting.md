# Android Web Meeting Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Allow Android browser users to join CloudMeet meetings in the browser through Jitsi's existing mobile web flow.

**Architecture:** Keep the change in the CloudMeet app-web Jitsi External API options: enable `MOBILE_APP_PROMO`, which selects Jitsi's existing mobile page with a browser-join action. Add a source-level regression test, then build, publish, and deploy only the `app-web` service and verify on the connected Android device.

**Tech Stack:** Vue 3, TypeScript, Node.js test runner, Vite, GitHub Actions single-target patch workflow, Docker Compose, Android Chrome/CDP.

**Spec:** `docs/superpowers/specs/2026-12-03-android-web-meeting-design.md`

## Global Constraints

- Change only `jitsi-meet-web` and deploy only the `app-web` Compose service.
- Set `MOBILE_APP_PROMO` to `true`; do not change Jitsi `web`, Android app, API, gateway, or other services.
- Keep `VITE_JITSI_SERVER` configuration unchanged and use the checked-in build configuration.
- Build/publish/deploy using the approved single-service workflow and verify release source, digest, and origin evidence before deployment.
- Do not clear or reset Android browser login/session data.

## Review Focus

- Mobile browser policy: Jitsi must render its mobile browser-join flow rather than `NoMobileApp`; assert the External API overwrite is `true` in the regression test.
- Desktop regression: retain all other `JitsiFrame` External API settings unchanged; run the complete web regression suite and production build.
- Deployment scope: verify only Compose service `app-web` is recreated and all other services remain untouched.
- Origin contract: inspect the production bundle for the configured Jitsi origin and verify the iframe remains same-origin through the public entry.
- Real device behavior: after deployment, verify the Android invitation fallback can reach the meeting UI, not merely that the iframe document loads.

---

### Task 1: Enable and regression-test Jitsi mobile browser joining

**Files:**
- Modify: `src/components/JitsiFrame.vue:594-605`
- Create: `scripts/mobile-web-join.test.mjs`

**Interfaces:**
- Consumes: Existing `JitsiFrame` `interfaceConfigOverwrite` and the repository's Node `--test` regression discovery.
- Produces: A regression assertion that the Jitsi External API options keep `MOBILE_APP_PROMO: true`.

- [ ] **Step 1: Write the failing test**

Create `scripts/mobile-web-join.test.mjs` using `node:test` and `node:assert/strict`. Read `src/components/JitsiFrame.vue` and assert its External API overwrite contains `MOBILE_APP_PROMO: true`.

- [ ] **Step 2: Run test to verify it fails**

Run: `node --test scripts/mobile-web-join.test.mjs`
Expected: FAIL because the current source sets the option to `false`.

- [ ] **Step 3: Implement the minimal change**

Change only `MOBILE_APP_PROMO: false` to `MOBILE_APP_PROMO: true` in `src/components/JitsiFrame.vue`.

- [ ] **Step 4: Run regression test and full project checks**

Run: `node --test scripts/mobile-web-join.test.mjs`
Expected: PASS.

Run: `npm run verify`
Expected: all regression tests, production build, and WebView syntax check pass.

- [ ] **Step 5: Inspect the generated production bundle**

Inspect `dist` JavaScript to confirm the mobile promo override is enabled and the compiled Jitsi server origin follows the checked-in `.env` configuration. Reject the build if it embeds the prohibited `https://192.168.199.202` iframe origin for the default Electron entry.

### Task 2: Publish and deploy the app-web patch

**Files:**
- No deployment configuration edits unless the approved workflow explicitly requires none; deployment state is updated only on the target server's `.env` and Compose `app-web` service.

**Interfaces:**
- Consumes: Task 1's verified source commit and production behavior.
- Produces: Published patch release with a validated `app-web` manifest/digest, deployed `app-web` container, and captured Android verification.

- [ ] **Step 1: Verify deployment inputs**

Confirm current approved single-build workflow main SHA, `app-web` source repository/main SHA, published base revision `82`, TLS mode `caddy-public-acme`, origin `https://cloudmeet.stevenzxs.cn`, architecture `amd64`, SSH profile `cloudmeet-118`, instance `/home/cloudmeet`, Compose project `cloudmeet`, service `app-web`.

- [ ] **Step 2: Trigger single-service patch build and publication**

Dispatch `.github/workflows/build-single.yml` with `base_revision=82`, `target=app-web`, `expected_tls_mode=caddy-public-acme`, `expected_origin=https://cloudmeet.stevenzxs.cn`, `architecture=amd64`, `publish_images=true`.

- [ ] **Step 3: Verify release evidence before deployment**

Require successful run, target `app-web`, source commit matching the intended source, patch manifest, verified archive/image digest, and release assets. Stop without deployment if any evidence differs or is missing.

- [ ] **Step 4: Deploy only app-web**

Back up `/home/cloudmeet/.env`, update only `IMAGE_APP_WEB` to the verified patch image, then run `docker compose up -d --no-deps app-web` from `/home/cloudmeet`. Do not run a whole-stack update.

- [ ] **Step 5: Verify deployment and browser-origin contract**

Confirm `cloudmeet-app-web-1` runs the verified image and is running; confirm other service containers were not recreated. Through `https://cloudmeet.stevenzxs.cn`, verify the new static asset is served and the generated Jitsi iframe origin is same-origin.

- [ ] **Step 6: Verify Android invite flow**

On the connected Android Chrome device, open `https://cloudmeet.stevenzxs.cn/cm/invite?room=207734023&subject=12`, select the browser join fallback, and verify the Jitsi mobile page offers browser joining and the participant reaches the meeting UI. Record any remaining signaling/media issue separately; iframe load alone is not acceptance.
