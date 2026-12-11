import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'

const stage = readFileSync(new URL('../src/components/MeetingStage.vue', import.meta.url), 'utf8')
const jitsi = readFileSync(new URL('../../cloudmeet-web/modules/API/external/external_api.js', import.meta.url), 'utf8')
const jitsiApi = readFileSync(new URL('../../cloudmeet-web/modules/API/API.js', import.meta.url), 'utf8')
const toggleStart = stage.indexOf('async function toggleMinutesSummary')
const toggleEnd = stage.indexOf('function toggleMinutesPanel', toggleStart)
const toggle = stage.slice(toggleStart, toggleEnd)

test('minutes enable requests transcription and waits for its confirmed state before enabling summary', () => {
  assert.match(toggle, /waitForTranscriptionStatus\(api, 'ON'/)
  assert.match(toggle, /executeCommand\('startRecording',\s*\{\s*transcription:\s*true\s*\}\)/)
  assert.ok(toggle.indexOf('await confirmed') < toggle.indexOf('setMeetingSummaryEnabled(props.roomName, hostKey.value, enable)'))
})

test('minutes pause waits for confirmed transcription stop before pausing summary', () => {
  assert.match(toggle, /waitForTranscriptionStatus\(api, 'OFF'/)
  assert.match(toggle, /executeCommand\('stopRecording',\s*undefined,\s*true\)/)
  assert.ok(toggle.indexOf('await confirmed') < toggle.indexOf('setMeetingSummaryEnabled(props.roomName, hostKey.value, enable)'))
})

test('Jitsi External API supports transcription start and stop command payloads', () => {
  assert.match(jitsi, /startRecording\(options\)\s*\{[\s\S]*?executeCommand\('startRecording', options\)/)
  assert.match(jitsi, /stopRecording\(mode, transcription\)\s*\{[\s\S]*?executeCommand\('stopRecording', mode, transcription\)/)
  assert.match(jitsiApi, /wantsTranscription[\s\S]*?setRequestingSubtitles\(true/)
  assert.match(jitsiApi, /'stop-recording':[\s\S]*?setRequestingSubtitles\(false/)
  assert.match(jitsi, /'transcribing-status-changed': 'transcribingStatusChanged'/)
  assert.match(jitsiApi, /notifyTranscribingStatusChanged\(on\)/)
  assert.match(stage, /api\.addListener\('transcribingStatusChanged'/)
  assert.match(stage, /api\.removeListener\('transcribingStatusChanged'/)
})

test('transcription timeout and stale conference failures do not report an enabled summary', () => {
  const waiterStart = stage.indexOf('function waitForTranscriptionStatus')
  const waiterEnd = stage.indexOf('\n}', waiterStart) + 2
  const waiter = stage.slice(waiterStart, waiterEnd)
  assert.match(waiter, /TRANSCRIPTION_STATUS_TIMEOUT_MS/)
  assert.match(waiter, /jitsiApi\.value !== api \|\| status\.value !== 'joined'/)
  assert.match(toggle, /catch \(error\) \{[\s\S]*?await refreshMinutes\(\)/)
  assert.match(stage, /minutesSummaryBusy\.value/)
})
