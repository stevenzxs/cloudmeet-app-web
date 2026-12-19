export interface TranscriptSegmentLike {
  timestamp: string
  text: string
  speakerId?: string | null
  speakerName?: string | null
}

const TRAILING_PUNCTUATION_PATTERN = /[，。！？；、,.!?;\s]$/

function speakerKey(segment: TranscriptSegmentLike): string {
  return segment.speakerId || segment.speakerName || ''
}

function joinSegmentText(prev: string, next: string): string {
  if (!prev) return next
  if (!next) return prev
  return TRAILING_PUNCTUATION_PATTERN.test(prev) ? prev + next : `${prev}，${next}`
}

/**
 * Keeps one continuous paragraph per speaker, inserting a comma when the previous
 * fragment has no trailing punctuation. A new paragraph starts only when the
 * speaker changes; persisted segments remain untouched for minutes and download.
 */
export function mergeTranscriptFragments<T extends TranscriptSegmentLike>(segments: T[]): T[] {
  const merged: T[] = []
  for (const segment of segments) {
    const prev = merged[merged.length - 1]
    if (prev && speakerKey(prev) === speakerKey(segment)) {
      merged[merged.length - 1] = { ...prev, text: joinSegmentText(prev.text, segment.text) }
    } else {
      merged.push({ ...segment })
    }
  }
  return merged
}
