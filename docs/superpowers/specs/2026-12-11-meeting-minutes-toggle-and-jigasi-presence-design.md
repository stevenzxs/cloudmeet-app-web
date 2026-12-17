# Meeting Minutes Toggle and Jigasi Presence Design

## Intent
Fix two confirmed code-level failure modes: the Web minutes scheduling toggle should not wait for Jitsi transcription state, and Jigasi must tolerate a Participant whose MUC ChatRoomMember has not yet been attached.

## Goals and non-goals
- Keep the Web toggle aligned with its UI copy: enable/disable minutes scheduling through the minutes API only.
- Prevent presence updates from throwing when a transcription Participant is not yet associated with a ChatRoomMember.
- Add regression tests for both behaviors.
- Do not deploy, restart services, change configuration, or attempt to solve the separate ASR/provider silence without evidence.

## Approaches
1. Fix only the Jigasi null dereference: smallest change, but leaves the Web minutes toggle blocked. Not selected.
2. Fix both independent defects in their respective repositories: Web calls the scheduling API directly; Jigasi treats a not-yet-associated member as not requesting transcription. Selected because it addresses both demonstrated code paths and is testable in isolation.

## Constraints and implementation calls
- Preserve the existing API contract and host-key authorization for `/minutes/summary`.
- The minutes scheduling toggle must not issue `startRecording` or `stopRecording`.
- Jigasi's `isRequestingTranscription()` should return false if the ChatRoomMember is absent; later presence/member binding can supply the real state.
- Changes are local code/tests only; no production operations.
