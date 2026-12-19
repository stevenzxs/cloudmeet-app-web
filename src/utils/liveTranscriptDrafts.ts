export interface TranscriptionChunkPayload {
  messageID?: unknown
  final?: unknown
  stable?: unknown
  unstable?: unknown
}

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

/** Rolling ASR partials are intentionally not rendered; only finalized sentences trigger a silent refresh. */
export function hasFinalTranscript(chunk: TranscriptionChunkPayload): boolean {
  return typeof chunk.final === 'string' && chunk.final.trim().length > 0
}
