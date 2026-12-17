# Meeting Minutes Panel Transcription Design

## Intent

Opening the meeting-minutes panel starts live transcription and enables minutes
generation for the current meeting. Closing the panel stops transcription and
pauses minutes generation. The footer action remains an independent minutes
generation control and never changes transcription.

## Scope and constraints

- Keep the existing moderator/host gating and participant-disclosure confirmation.
- Use Jitsi's transcription start/stop commands and wait for its status event.
- Do not let the footer minutes-generation button start or stop transcription.
- Use the UI term “纪要总结”; avoid “总结调度”.
- Handle loss of moderator permission, leaving the meeting, and panel closure.

## Approaches considered

1. Couple the panel toggle to transcription and minutes generation, retaining
   the footer as a minutes-only control. **Selected**: matches the requested
   workflow and existing Jitsi status-confirmation pattern.
2. Start transcription only and leave minutes generation unchanged. Rejected:
   opening the panel is explicitly expected to start both.
3. Make the footer control own transcription as well. Rejected: it would merge
   two controls that the user explicitly wants independent.

## Design

Use one panel transition path that confirms the meeting is joined and the local
user is still moderator, starts/stops transcription, and updates minutes
generation for that same transition. Opening is gated on participant disclosure
being recorded. Closing or losing eligibility shuts down both features. The
footer action changes only the minutes-generation API state. Rename visible
summary-scheduling copy to “纪要总结”.

## Acceptance

- Opening the panel starts transcription and enables minutes generation.
- Closing the panel stops transcription and pauses minutes generation.
- The footer action changes minutes generation only.
- Failed or unconfirmed transcription state does not falsely report success.
- Relevant visible copy uses “纪要总结”.
