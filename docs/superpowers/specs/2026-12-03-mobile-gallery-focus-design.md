# `/cm/mobile` Participant Gallery and Fullscreen Focus

## Intent

Make mobile browser meetings easier to follow by keeping participant videos in
a scrollable gallery, with the local participant in a small top-right picture.
Allow a double-click on a participant video to focus that video in browser
fullscreen, then restore the gallery on exit.

## Goals

- Scope the new behavior to `/cm/mobile` web meetings only.
- Portrait: show remote participant videos in one column.
- Landscape: show remote participant videos in two columns; keep tile width
  consistent with the portrait tile width rather than stretching across the
  viewport.
- Allow vertical scrolling when there are more participants than fit onscreen.
- Keep the local participant video in a small floating window at the top-right
  in gallery mode.
- Double-clicking a participant video enters browser fullscreen and shows only
  that participant's video. The participant list and local video window are
  hidden while focused.
- Exiting fullscreen restores the gallery and local video window.
- Preserve existing desktop and Android-native behavior.

## Non-goals

- Do not alter the configured Jitsi server URL, build origins, or deployment.
- Do not change meeting audio/video transport or create duplicate video streams.
- Do not redesign desktop or Android layouts.
- Do not use a CSS-only rearrangement that bypasses Jitsi participant tracks.

## Constraints

- `MeetingStage.vue` already owns Jitsi layout commands and distinguishes
  mobile-browser meetings through `mobileBrowserJoin`.
- Fullscreen must use the browser Fullscreen API and respond to actual fullscreen
  state changes, including user/browser exit.
- Access to Jitsi iframe video elements requires the meeting page and iframe to
  share an origin. Verify this at runtime on the public deployment before
  claiming end-to-end validation.
- Build with the checked-in environment configuration; do not modify `.env` as
  part of this feature.

## Approaches

1. **Selected — mobile-only gallery/focus layer over existing Jitsi tracks.**
   Reuse Jitsi's participant video elements and current meeting controller,
   applying mobile-only one/two-column sizing, local-video floating placement,
   and browser fullscreen focus. This best matches the requested behavior while
   avoiding duplicate streams and preserving non-mobile behavior.
2. **Use Jitsi tile-view presets only.** This is simpler, but does not reliably
   express a one-column portrait/two-column landscape gallery, a fixed portrait
   tile width in landscape, local-video picture placement, and fullscreen focus
   as one coherent mobile layout.
3. **Build a separate video grid from copied streams.** Rejected because it
   duplicates track ownership and risks playback, cleanup, and device/resource
   regressions.

## Design

- Keep a mobile gallery state and a focused-participant state separate from the
  desktop fullscreen state.
- In gallery mode, lay out remote Jitsi video tiles in a vertically scrollable
  container. Select one column in portrait and two in landscape. Constrain tile
  width to the portrait tile width in landscape. Float the local participant
  tile at the top-right without consuming a gallery column.
- On double-click of a remote participant tile, record that participant and
  request browser fullscreen for the meeting video stage. While the browser
  reports the stage as fullscreen, hide the gallery and local floating tile and
  display only the focused participant video.
- On fullscreen exit, clear focus and restore the gallery and local tile.
- Handle rejected fullscreen requests, missing participant tracks, participant
  departure, and browser-driven fullscreen exit without leaving the UI stuck in
  focused state.
- Avoid changing desktop main-video selection, Android fullscreen, and existing
  meeting behavior outside the mobile-browser flow.

## Acceptance

- `/cm/mobile` portrait meetings show remote videos in one scrollable column.
- `/cm/mobile` landscape meetings show remote videos in two scrollable columns,
  with tile width matching portrait sizing.
- The local video appears as a small top-right overlay in gallery mode.
- Double-clicking a remote video enters browser fullscreen showing only that
  participant video; the local overlay and other participants are hidden.
- Exiting fullscreen restores the gallery and local overlay.
- Fullscreen denial, browser-initiated exit, and participant removal do not leave
  stale focus or hide the gallery.
- Desktop and Android-native layout behavior remains unchanged.
- Relevant tests and production build pass. Public page and iframe origins and
  the served static asset are verified before claiming deployed runtime
  acceptance.
