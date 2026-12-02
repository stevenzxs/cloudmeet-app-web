# Login Default Desktop Redirect Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** After a successful `/login`, navigate to `/desktop` unless an explicit `redirect` query parameter is present.

**Architecture:** Keep the behavior in the existing login submit handler. Preserve the existing query redirect and change only its fallback route.

**Tech Stack:** Vue 3, TypeScript, Vue Router, Vite.

**Spec:** `docs/superpowers/specs/2026-12-02-login-default-desktop-design.md`

## Global Constraints

- Preserve explicit `redirect` handling.
- Do not change direct `/` route behavior.
- Keep the checked-in `.env` `VITE_JITSI_SERVER` value unchanged.

## Review Focus

- Explicit redirect present: continue navigating to that exact redirect (covered by unchanged existing logic; no behavior rewrite).
- No redirect query: default to `/desktop` (covered by static/source assertion and build).
- Root route direct access: leave route table unchanged (covered by reviewing diff scope).

---

### Task 1: Change the login fallback route

**Files:**
- Modify: `src/views/LoginView.vue:21`

**Interfaces:**
- Consumes: existing `route.query.redirect` and Vue Router instance.
- Produces: existing redirect behavior with `/desktop` as the no-query fallback.

- [ ] **Step 1: Update the fallback**

Change the fallback in the `redirect` expression from `'/'` to `'/desktop'`; leave the explicit query check and `router.replace(redirect)` untouched.

- [ ] **Step 2: Verify the source behavior**

Run a focused source assertion that the handler still uses `route.query.redirect` and defaults to `'/desktop'`.

- [ ] **Step 3: Build the app**

Run: `npm run build`

Expected: Vite completes successfully. Do not publish or deploy unless separately requested.
