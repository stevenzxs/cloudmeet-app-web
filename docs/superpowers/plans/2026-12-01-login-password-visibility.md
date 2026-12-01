# Login Password Visibility Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Add an accessible eye control to show or hide the password on the login page.

**Architecture:** Keep the behavior local to `LoginView.vue` using Vue `ref`; default to hidden. A non-submit button toggles the input type and exposes a changing accessible label.

**Tech Stack:** Vue 3, TypeScript, scoped CSS, existing frontend test/build tooling.

**Spec:** Approved in conversation: modify only the login page, default hidden, accessible show/hide eye button, no auth or deployment behavior changes.

## Global Constraints

- Modify only `src/views/LoginView.vue`.
- Preserve the existing login flow and styling direction.
- Do not add dependencies or alter API/auth behavior.

## Review Focus

- Password stays hidden initially; verify the input begins as `type="password"`.
- Toggle is keyboard accessible and does not submit the form; verify `type="button"` and accessible label.
- Toggle changes both visibility and label consistently; verify interaction in tests/build checks.

---

### Task 1: Add password visibility toggle

**Files:**
- Modify: `src/views/LoginView.vue`
- Test: existing login component/UI test coverage if present; otherwise validate through the project verification command.

- [ ] Add a `showPassword` ref defaulting to `false` and bind the password input type to it.
- [ ] Add an adjacent eye button with `type="button"`, accessible label switching between “显示密码” and “隐藏密码”, and toggle handler.
- [ ] Add scoped styling so the button aligns inside/alongside the existing password field without changing the page layout materially.
- [ ] Run the relevant login tests (if present) and `npm run verify`; confirm no failures.
- [ ] Review the diff and confirm only the requested file changed.
