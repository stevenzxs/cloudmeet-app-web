# Mobile Browser Meeting Toolbar Design

## Intent

Make the `/cm/mobile` meeting page easier to use on phones by keeping the four primary meeting actions visible and evenly distributed, while moving secondary controls out of the crowded bottom bar.

## Goals

- On the mobile-browser meeting route only, show four evenly distributed icon-and-label actions in this order: audio, video, More, end meeting.
- Audio/video labels and icons reflect the next action for the current state (for example, “取消静音” while muted and “静音” while unmuted).
- More opens a mobile bottom sheet containing screen sharing, participants, chat, and all other toolbar actions currently available in this meeting.
- Preserve existing command/state handling and the existing end-meeting confirmation choices.

## Non-goals and constraints

- Do not change desktop meeting pages or Android WebView toolbar behavior.
- Do not infer the mode from user agent, viewport size, or Android embedding state. The `/mobile` route opts in explicitly through `MobileMeetingView` → `MeetingStage` → `CustomToolbar`.
- Keep the change limited to toolbar presentation and action placement; do not alter meeting permissions or Jitsi command semantics.
- Indicate or disable screen sharing when the browser/device does not support it.

## Approaches

1. Add an explicit mobile-browser toolbar mode to the existing shared `CustomToolbar` and pass it from the `/mobile` route. This reuses existing actions and state while isolating the new presentation. **Selected.**
2. Create a separate toolbar implementation. Rejected because it duplicates action behavior and state synchronization.
3. Infer mobile mode from viewport or user agent. Rejected because it can drift and accidentally affect Android or desktop.

## Design

`MobileMeetingView` already opts into `mobileBrowserJoin`; pass a dedicated toolbar-mode prop from that route through `MeetingStage`. In that mode, render four equal-width primary controls with `space-around`-like spacing. Put the remaining controls in a bottom-sheet More menu, including screen sharing, participants, chat, and role-dependent/optional tools. Preserve current desktop markup behavior and Android-specific drawer behavior by keeping those paths gated separately.

## Acceptance

- `/cm/mobile` renders exactly four primary toolbar actions in the requested order with even spacing.
- Opening More exposes the secondary actions and closes/dispatches appropriately when one is selected.
- Audio/video states and labels remain synchronized with Jitsi.
- Desktop and Android toolbar behavior remains unchanged.
- Regression tests cover route opt-in, four-action layout/contents, and existing platform isolation.
