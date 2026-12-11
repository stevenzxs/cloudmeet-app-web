import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'

const stage = readFileSync(new URL('../src/components/MeetingStage.vue', import.meta.url), 'utf8')
const toggleStart = stage.indexOf('async function toggleMinutesSummary')
const toggleEnd = stage.indexOf('function toggleMinutesPanel', toggleStart)
const toggle = stage.slice(toggleStart, toggleEnd)

test('minutes enable updates summary scheduling without starting transcription', () => {
  assert.match(toggle, /await setMeetingSummaryEnabled\(props\.roomName, hostKey\.value, enable\)/)
  assert.doesNotMatch(toggle, /waitForTranscriptionStatus/)
  assert.doesNotMatch(toggle, /executeCommand\('startRecording'/)
})

test('minutes pause updates summary scheduling without stopping transcription', () => {
  assert.match(toggle, /await setMeetingSummaryEnabled\(props\.roomName, hostKey\.value, enable\)/)
  assert.doesNotMatch(toggle, /waitForTranscriptionStatus/)
  assert.doesNotMatch(toggle, /executeCommand\('stopRecording'/)
})

test('summary API failures refresh persisted state and release the busy state', () => {
  assert.match(toggle, /catch \(error\) \{[\s\S]*?await refreshMinutes\(\)/)
  assert.match(toggle, /minutesSummaryBusy\.value = false/)
})
