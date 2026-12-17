# Cloud Minutes Panel Failure-State Design

## Intent

Let the meeting host open and use the minutes panel even when Jitsi transcription does not start, while clearly reporting transcription state instead of hiding the panel or implying success.

## Scope and constraints

- Change only the local CloudMeet Web implementation and its regression tests; do not change or deploy production services.
- Preserve current host/moderator eligibility checks, participant disclosure, and independent minutes-summary control.
- Follow the Jitsi External API contract for starting and stopping transcription.
- On close or loss of eligibility, keep the existing cleanup intent; surface failures without claiming transcription stopped when unconfirmed.

## Approaches considered

1. **Show panel first, report transcription state inside it (selected).** The panel remains usable if transcription startup fails; status and retry affordance explain what happened. This directly addresses the invisible-panel failure while preserving truthful status.
2. Keep panel visibility gated on transcription success. Rejected because the server-side transcription issue would continue to make the panel unavailable.

## Design

When the host clicks “云纪要”, record participant disclosure as today, open the panel immediately, and start transcription asynchronously. Do not enable minutes summarization until the start flow reaches the appropriate success state. While startup is pending, display a pending state; on failure or timeout, keep the panel open and show an actionable error/retry state. Retry must not duplicate disclosure or start requests while one is pending. Correct stop-transcription command arguments to the deployed Jitsi External API contract and retain bounded status confirmation. Keep the footer summary toggle independent from transcription.

## Acceptance

- The panel opens even if transcription startup times out or reports an error.
- Pending, active, and failed transcription states are distinguishable in the panel; failure is never presented as active.
- Retrying after failure does not rebroadcast disclosure or issue overlapping start attempts.
- Stop uses the documented Jitsi arguments and reports an unconfirmed stop honestly.
- Existing moderator gating, disclosure, summary toggle behavior, and close/permission-loss cleanup remain covered by regression tests.
- No production service or configuration is changed.
