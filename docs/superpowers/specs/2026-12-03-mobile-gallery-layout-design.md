# `/cm/mobile` Participant Gallery Layout

## Intent

Keep `/cm/mobile` in an all-participant gallery layout throughout a meeting, matching the adaptive tiled-video experience of the Android app. Selecting a participant video must not switch to speaker-focused large video.

## Goals

- Activate and maintain Jitsi's native tile view only for `/cm/mobile`.
- Preserve the existing responsive grid sizing and paging behavior.
- Ensure participant selection cannot leave gallery mode.

## Non-goals and anti-goals

- Do not change desktop or Android-native toolbar/layout behavior.
- Do not replace Jitsi's video layout with direct CSS rearrangement of iframe video elements.
- Do not change the configured Jitsi server, build origins, or deployment state.

## Constraints

- `MeetingStage.vue` already contains tile-view activation and responsive grid logic.
- Strict grid behavior accesses the Jitsi iframe DOM and requires same-origin page and iframe.
- Follow `AGENTS.md`: build with checked-in configuration; do not switch `VITE_JITSI_SERVER` between builds.

## Approaches

1. **Selected — Jitsi native tile view plus mobile-only lock.** Reuse the existing tile sizing/paging machinery and keep the mobile meeting in tile view when participant selection or layout events would otherwise change it. This is the narrowest fit for the existing implementation.
2. Set tile view only on join. This is simpler but does not meet “always gallery” if later interaction or state changes leave tile view.
3. Force an independent CSS grid over iframe video elements. This conflicts with Jitsi's virtualized/paged layout and iframe ownership, so it is rejected.

## Design

Scope the persistent gallery behavior to the web `/cm/mobile` flow. Activate Jitsi tile view after join, use existing responsive grid and paging calculations, and restore tile view if an action would switch to speaker-focused layout. Keep other meeting modes unchanged. Test the mobile-specific behavior and regression boundaries, and verify iframe-origin assumptions before relying on DOM layout hooks.

## Acceptance

- `/cm/mobile` remains in participant gallery after join and after clicking a participant video.
- Existing grid sizing/paging remains available at narrow and wider mobile viewport sizes.
- Desktop and Android behavior is unchanged.
- Relevant tests and production build pass; generated bundle retains the checked-in Jitsi origin.
