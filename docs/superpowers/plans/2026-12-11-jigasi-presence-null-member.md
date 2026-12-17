# Jigasi Presence Null Member Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task.

**Goal:** Prevent participant presence handling from throwing when a transcription Participant has no associated ChatRoomMember yet.

**Architecture:** Guard the absent member in `Participant.isRequestingTranscription()` and return false until the participant has a MUC member; preserve existing extension parsing for initialized members.

**Tech Stack:** Java, Maven, JUnit (project test setup).

**Spec:** `docs/superpowers/specs/2026-12-11-meeting-minutes-toggle-and-jigasi-presence-design.md`

## Global Constraints
- An unassociated participant is not considered to request transcription.
- Existing transcription-request presence semantics remain unchanged for associated members.
- Do not deploy, restart services, or change configuration.

## Review Focus
- No ChatRoomMember: return false without throwing.
- Associated member with no request extension: return false.
- Associated member with true request extension: return true.

---

### Task 1: Make transcription request checks safe during participant initialization

**Files:**
- Modify: `src/main/java/org/jitsi/jigasi/transcription/Participant.java`
- Test: `src/test/java/org/jitsi/jigasi/transcription/ParticipantTest.java`

**Interfaces:**
- Consumes: `Participant.isRequestingTranscription()` and the existing participant/member setters.
- Produces: null-safe request check returning false until a ChatRoomMember is bound.

- [ ] Add focused tests for absent member and existing presence-extension behavior using current project fixtures/mocks.
- [ ] Run the focused Maven test and confirm the absent-member case fails with the current implementation.
- [ ] Implement the minimal null/type guard and preserve existing extension semantics.
- [ ] Run focused test and the full `mvn test` suite in `D:/code/jitsi/cloudmeet-jigasi`.
