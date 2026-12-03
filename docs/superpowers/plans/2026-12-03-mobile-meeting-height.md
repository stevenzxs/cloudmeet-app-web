# Mobile Meeting Full-Bleed Iframe Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** In the mobile browser meeting route, make the Jitsi iframe fill the viewport and float the existing custom toolbar over it at the bottom.

**Architecture:** Keep the viewport-sized flex page and `MeetingStage` structure. Scope an overlay rule to `MeetingStage`'s existing `mobileBrowserJoin` prop so only the mobile browser route positions the toolbar slot absolutely at the bottom above the full-height iframe. Preserve desktop, Android, and polling layout behavior.

**Tech Stack:** Vue 3, scoped CSS, Node.js built-in test runner, Playwright browser verification.

**Spec:** `docs/superpowers/specs/2026-12-03-mobile-meeting-height-design.md`

## Global Constraints

- Keep `VITE_JITSI_SERVER` at `https://118.193.36.35:8443`; do not override it.
- Do not publish or deploy as part of this fix.
- Preserve same-origin runtime selection for public and internal entry points.

## Review Focus

- Mobile browser route: iframe must extend to viewport bottom behind toolbar; test at 390x844.
- Toolbar overlay: slot must be bottom anchored, above the iframe, interactive, and not consume flex height; test bounding boxes and z-index.
- Desktop/non-mobile behavior: toolbar must continue to reserve its existing space; verify via existing desktop route/regression coverage.
- Android behavior: existing fullscreen show/hide positioning must not change; verify selector scoping and existing Android tests.
- Short/desktop viewport: no document overflow; verify at 1280x720 and 390x844.

---

### Task 1: Overlay toolbar on mobile browser meeting stage

**Files:**
- Modify: `src/components/MeetingStage.vue`
- Modify: `src/views/MobileMeetingView.vue`
- Test: `scripts/mobile-meeting-layout.test.mjs`

**Interfaces:**
- Consumes: `MeetingStage` prop `mobileBrowserJoin` and `.meeting-stage__toolbar-slot`.
- Produces: mobile-only root modifier and bottom overlay positioning; the iframe fills the viewport behind it.

- [ ] **Step 1: Extend regression assertions**

Update the layout test to require the full viewport parent styles and a root modifier scoped to `mobileBrowserJoin`; assert the scoped CSS places the mobile toolbar slot absolutely at `bottom: 0` with an overlay z-index, without modifying the shared toolbar slot's normal flex sizing.

- [ ] **Step 2: Run the regression test and confirm it fails**

Run: `node --test scripts/mobile-meeting-layout.test.mjs`
Expected: FAIL because the stage has no mobile-browser overlay modifier/rule.

- [ ] **Step 3: Implement the mode-scoped overlay**

Add a mobile-browser modifier class to the `MeetingStage` root when `mobileBrowserJoin` is true. Add a CSS rule for that modifier and `.meeting-stage__toolbar-slot`: `position:absolute; left:0; right:0; bottom:0; z-index:40`. Keep the shared slot flex styles intact for other routes. Keep `.mobile-meeting-page` full-screen flex column with `height:100dvh` and `min-height:0`.

- [ ] **Step 4: Run regression and browser checks**

Run: `node --test scripts/mobile-meeting-layout.test.mjs` and `npm test`.
In Playwright on the running meeting route, verify at 390x844 and 1280x720 that the iframe bounds cover the stage, toolbar slot sits at the bottom above it, viewport/document dimensions match with no overflow, and page/Jitsi origins match. At each viewport, iframe height should equal stage height, not stage height minus toolbar height.

- [ ] **Step 5: Build and inspect configured origin**

Run: `npm run build`. Inspect generated JavaScript and confirm it contains the configured `https://118.193.36.35:8443` runtime selection and no unconditional default Jitsi iframe origin of `https://192.168.199.202`.
