# Mobile Invite Join Design

## Intent

Give invite recipients a straightforward browser-join path on phones without changing the Electron/desktop experience. The shared `/cm/invite?room=...&subject=...` page keeps its two actions; **Open web to join** routes to a dedicated `/cm/mobile` page.

## Goals

- Preserve the invite URL and its room/subject parameters.
- Keep **Reopen desktop** behavior unchanged.
- Add `/cm/mobile?room=...&subject=...` as an authenticated mobile-browser meeting entry.
- If unauthenticated, redirect through `/login` and return to the original mobile URL after login.
- Reuse the Chinese display name already cached by login (`cloudmeet-user-v1`) as the Jitsi participant display name.
- Join directly without leaving Jitsi's mobile app-vs-browser choice screen exposed or blocked by the CloudMeet loading overlay.
- Reuse existing meeting infrastructure where safe; do not change `/cm/desktop` behavior.

## Non-goals and constraints

- No changes to Electron, desktop invite behavior, server configuration, Jitsi services, or media/network configuration.
- No new authentication mechanism or nickname prompt.
- Do not put credentials in the invite URL.
- Invalid or missing room values must not mount Jitsi; show a clear invalid-invite path or return to the invite page.
- Preserve meeting subject across login redirect and meeting entry.

## Approaches considered

1. **Dedicated mobile route and view (selected):** `/cm/mobile` validates the invite query and reuses the existing meeting stage with mobile-specific join behavior. The invite page's web button targets it. This cleanly isolates mobile behavior from `/cm/desktop` and the generic meeting page.
2. **Extend generic `/cm/meeting/:roomName`:** fewer files, but mobile invite behavior becomes entangled with existing web invite and desktop routing assumptions.
3. **Make `/cm/desktop` responsive:** rejected because that route is explicitly for Electron and desktop web; changing it risks regressions and does not establish a clear mobile entry contract.

## Behavior

1. `/cm/invite` continues to render **Reopen desktop** and **Open web to join**. Only the latter changes destination to `/cm/mobile?room=<room>&subject=<subject>`.
2. `/cm/mobile` is protected by the existing auth guard. Unauthenticated users go to `/login?redirect=<encoded original mobile URL>`.
3. Successful login already saves `user.chineseName` through `saveUser()` to the browser cache. After redirect, the mobile view reads that name and supplies it as the meeting display name.
4. The mobile view mounts the meeting stage and joins the room directly. It must not depend on clicking a Jitsi UI element underneath a CloudMeet loader. Implement the narrowest Jitsi integration that skips the mobile choice screen for this route while retaining the Jitsi iframe; do not add a broad global configuration change.
5. Normal meeting lifecycle, errors, leave behavior, and meeting subject remain consistent with the existing web meeting stage.

## Verification

- Unit/regression coverage: invite web action builds `/cm/mobile` URL preserving room and subject; invalid room is rejected; mobile route requires auth and keeps its full redirect query.
- Verify login caches the Chinese name and the mobile route passes it into Jitsi `userInfo.displayName`.
- Browser/device test: invite web action → login if needed → mobile meeting page; no visible Jitsi “in browser” choice and no indefinite “joining” overlay; confirm `videoConferenceJoined` and leave cleanly.
- Confirm desktop action still targets the existing custom-protocol flow and `/cm/desktop` route is unchanged.
- Run repository regression suite and production build.

## Implementation calls

- Reuse existing `MeetingStage` and `JitsiFrame` unless investigation shows a safe route-specific prop/config is insufficient.
- Keep any mobile auto-join behavior explicitly scoped to the `/cm/mobile` route; generic `/cm/meeting` and desktop routes remain unchanged.
- The existing logged-in user's cached Chinese name is authoritative; no extra prompt is introduced.
