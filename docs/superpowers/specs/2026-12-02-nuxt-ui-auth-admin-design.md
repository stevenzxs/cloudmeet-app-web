# Nuxt UI adoption for login and admin users

## Intent

Adopt the real Nuxt UI component library and Tailwind CSS in the existing CloudMeet Vue 3 + Vite application. Redesign `/login` and `/admin/users` now, and make the integration available to future pages, while keeping existing pages such as `/cm/desktop` visually and behaviorally unchanged.

## Goals

- Integrate `@nuxt/ui` using its official Vue/Vite plugin setup, without migrating the app to the Nuxt framework.
- Use Nuxt UI components and Tailwind utilities for `/login` and `/admin/users`.
- Preserve existing routing, API interactions, authentication, redirect, account management and responsive behavior.
- Isolate any global CSS/preflight effects so untouched legacy pages remain unchanged.
- Leave the shared integration ready for new pages to opt into Nuxt UI and Tailwind.

## Non-goals and anti-goals

- Do not migrate Vue Router, Vite, or the application shell to Nuxt.
- Do not redesign or alter existing pages outside `/login` and `/admin/users`, especially `/cm/desktop`.
- Do not change APIs, authorization rules, or user-management capabilities.
- Do not publish or deploy as part of this work.

## Approaches considered

1. **Official Nuxt UI Vue/Vite integration (selected):** install Nuxt UI and Tailwind, configure the supported Vite plugin, and use the actual components on the two target routes. This meets the component-library request without a framework migration. CSS isolation must be verified because the plugin and styles may have application-wide effects.
2. Recreate Nuxt UI appearance with local Vue components and Tailwind only. This reduces integration risk but does not satisfy the requirement to actually use Nuxt UI.
3. Migrate the whole application to Nuxt. This is unnecessary for Nuxt UI, changes app-wide routing/build behavior, and conflicts with protecting existing pages.

## Design and implementation boundaries

- Retain the current Vue 3 + Vite entry point and Vue Router.
- Register the official `@nuxt/ui/vite` plugin and Tailwind CSS as documented for Vue projects.
- Add only the Nuxt UI/Tailwind stylesheet integration required by the official setup. Inspect reset/preflight and theme behavior; scope or neutralize effects on legacy routes as necessary rather than changing their styles.
- Update only `LoginView.vue`, `AdminUsersView.vue`, and narrowly scoped integration/configuration files. Shared app shell and legacy page components are out of scope.
- Login keeps its current validation, busy/error states, authentication call, explicit `redirect` handling, and default `/desktop` redirect.
- Admin users keeps existing list, search, filters, pagination, create, approve/reject, enable/disable, and password-management behavior.
- Visual direction: polished, restrained CloudMeet admin UI using Nuxt UI's accessible primitives, clear hierarchy, responsive layout, and existing brand typography/colors where practical. Do not introduce unrelated product flows.

## Validation

- Run focused auth-flow and admin-user regression tests, then the full test suite and production build.
- Verify Nuxt UI components resolve and render in the Vite build.
- Review the diff to confirm only the two target pages and necessary shared integration/configuration changed.
- Verify existing legacy styles and behavior are not intentionally modified; if browser verification is available, compare `/cm/desktop` before and after.

## Remaining implementation calls

- Choose the exact Nuxt UI components and page layout based on the current page behavior and official component API.
- Choose the narrowest workable CSS isolation mechanism after inspecting the plugin's generated styles and Tailwind preflight behavior.
