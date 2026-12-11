import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'

const stage = readFileSync(new URL('../src/components/MeetingStage.vue', import.meta.url), 'utf8')
const toggleStart = stage.indexOf('async function toggleMinutesSummary')
const toggleEnd = stage.indexOf('async function openMinutesPanel', toggleStart)
const toggle = stage.slice(toggleStart, toggleEnd)

test('minutes enable updates minutes-summary state without starting transcription', () => {
  assert.match(toggle, /await setMeetingSummaryEnabled\(props\.roomName, hostKey\.value, enable\)/)
  assert.doesNotMatch(toggle, /waitForTranscriptionStatus/)
  assert.doesNotMatch(toggle, /executeCommand\('startRecording'/)
})

test('minutes pause updates minutes-summary state without stopping transcription', () => {
  assert.match(toggle, /await setMeetingSummaryEnabled\(props\.roomName, hostKey\.value, enable\)/)
  assert.doesNotMatch(toggle, /waitForTranscriptionStatus/)
  assert.doesNotMatch(toggle, /executeCommand\('stopRecording'/)
})

test('minutes panel opens transcription before enabling minutes and closes both', () => {
  const start = stage.indexOf('async function openMinutesPanel')
  const close = stage.indexOf('async function closeMinutesPanel', start)
  const end = stage.indexOf('\n}', close)
  const opening = stage.slice(start, close)
  const closing = stage.slice(close, end)

  assert.ok(start >= 0 && close > start, 'panel uses explicit asynchronous open and close handlers')
  assert.match(opening, /minutesDisclosureRecorded\.value/)
  assert.match(opening, /executeCommand\('startRecording'/)
  assert.match(opening, /waitForTranscriptionStatus\(api, 'ON'\)/)
  assert.match(opening, /setMeetingSummaryEnabled\(props\.roomName, hostKey\.value, true\)/)
  assert.match(closing, /executeCommand\('stopRecording'/)
  assert.match(closing, /waitForTranscriptionStatus\(api, 'OFF'\)/)
  assert.match(closing, /setMeetingSummaryEnabled\(props\.roomName, hostKey\.value, false\)/)
})

test('transcription status waiter is bounded and verifies the active meeting connection', () => {
  assert.match(stage, /const TRANSCRIPTION_STATUS_TIMEOUT_MS\s*=\s*15_000/)
  assert.match(stage, /api\.addListener\('transcribingStatusChanged'/)
  assert.match(stage, /api\.removeListener\('transcribingStatusChanged'/)
  assert.match(stage, /jitsiApi\.value !== api \|\| status\.value !== 'joined'/)
})

test('summary API failures refresh persisted state and release the busy state', () => {
  assert.match(toggle, /catch \(error\) \{[\s\S]*?await refreshMinutes\(\)/)
  assert.match(toggle, /minutesSummaryBusy\.value = false/)
})
