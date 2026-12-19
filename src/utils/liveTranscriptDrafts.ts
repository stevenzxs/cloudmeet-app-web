export interface LiveTranscriptDraft {
  id: string
  text: string
  speakerId: string | null
  speakerName: string | null
  updatedAt: number
}

export interface TranscriptionChunkPayload {
  messageID?: unknown
  participant?: {
    id?: unknown
    name?: unknown
  } | null
  final?: unknown
  stable?: unknown
  unstable?: unknown
}

export const LIVE_DRAFT_TTL_MS = 10_000
export const MAX_LIVE_DRAFTS = 4

/**
 * Jitsi's `API.notifyTranscriptionChunkReceived(data)` posts `{ name, data }`,
 * and `external_api.js` forwards the remaining fields as `{ data: {...} }`.
 * Accept both that nested envelope and a flat chunk object.
 */
export function unwrapTranscriptionChunk(payload: unknown): TranscriptionChunkPayload | null {
  if (!payload || typeof payload !== 'object') return null
  const record = payload as Record<string, unknown>
  if (record.data && typeof record.data === 'object' && !Array.isArray(record.data)) {
    return record.data as TranscriptionChunkPayload
  }
  return record as TranscriptionChunkPayload
}

function asNonEmptyString(value: unknown): string | null {
  return typeof value === 'string' && value.trim() ? value.trim() : null
}

/**
 * Applies a Jitsi `transcription-chunk-received` payload to the transient preview rows.
 * Interim ASR chunks from FunASR are rolling non-cumulative windows, so the latest text
 * replaces the draft for that utterance. A final chunk removes the draft and signals the
 * caller to refresh persisted segments from the API.
 */
export function applyTranscriptionChunk(
  drafts: LiveTranscriptDraft[],
  chunk: TranscriptionChunkPayload,
  now = Date.now(),
): { drafts: LiveTranscriptDraft[]; finalized: boolean } {
  const participantId = asNonEmptyString(chunk.participant?.id)
  const messageId = asNonEmptyString(chunk.messageID) ?? participantId
  if (!messageId) return { drafts, finalized: false }

  if (asNonEmptyString(chunk.final)) {
    return {
      drafts: drafts.filter((draft) => draft.id !== messageId),
      finalized: true,
    }
  }

  const text = asNonEmptyString(chunk.stable) ?? asNonEmptyString(chunk.unstable)
  if (!text) return { drafts, finalized: false }

  const next: LiveTranscriptDraft = {
    id: messageId,
    text,
    speakerId: participantId,
    speakerName: asNonEmptyString(chunk.participant?.name),
    updatedAt: now,
  }
  const merged = [...drafts.filter((draft) => draft.id !== messageId), next]
  return { drafts: merged.slice(-MAX_LIVE_DRAFTS), finalized: false }
}

/** Removes drafts that have not received an update within `ttlMs`. */
export function pruneLiveDrafts(
  drafts: LiveTranscriptDraft[],
  now = Date.now(),
  ttlMs = LIVE_DRAFT_TTL_MS,
): LiveTranscriptDraft[] {
  return drafts.filter((draft) => now - draft.updatedAt <= ttlMs)
}
