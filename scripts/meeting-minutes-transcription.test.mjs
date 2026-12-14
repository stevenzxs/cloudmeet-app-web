import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import ts from 'typescript'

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

test('minutes panel opens before transcription confirmation and keeps a retry path', () => {
  const start = stage.indexOf('async function openMinutesPanel')
  const close = stage.indexOf('async function closeMinutesPanel', start)
  const end = stage.indexOf('\n}', close)
  const opening = stage.slice(start, close)
  const closing = stage.slice(close, end)

  assert.ok(start >= 0 && close > start, 'panel uses explicit asynchronous open and close handlers')
  assert.match(opening, /sendChatMessage/)
  assert.match(opening, /会议纪要与转写已启用/)
  assert.match(opening, /recordMeetingDisclosure\(props\.roomName, hostKey\.value\)/)
  assert.ok(opening.indexOf('recordMeetingDisclosure(props.roomName, hostKey.value)') < opening.indexOf("executeCommand('startRecording'"), 'record disclosure before starting transcription')
  assert.ok(opening.indexOf('sendChatMessage') < opening.indexOf("executeCommand('startRecording'"), 'broadcast before starting transcription')
  assert.doesNotMatch(stage, /我已向全体参会者说明/)
  assert.match(opening, /executeCommand\('startRecording'/)
  assert.match(opening, /waitForTranscriptionStatus\(api, 'ON'\)/)
  assert.ok(opening.indexOf('minutesPanelOpen.value = true') < opening.indexOf("waitForTranscriptionStatus(api, 'ON')"), 'show panel while startup is pending')
  assert.match(stage, /minutesTranscriptionStatus\.value = 'starting'/)
  assert.match(stage, /minutesTranscriptionStatus\.value = 'error'/)
  assert.match(stage, /@click="retryMinutesTranscription"/)
  assert.match(opening, /setMeetingSummaryEnabled\(props\.roomName, hostKey\.value, true\)/)
  assert.match(closing, /executeCommand\('stopRecording'/)
  assert.match(closing, /executeCommand\('stopRecording',\s*'file',\s*true\)/)
  assert.match(closing, /waitForTranscriptionStatus\(api, 'OFF'\)/)
  assert.match(closing, /setMeetingSummaryEnabled\(props\.roomName, hostKey\.value, false\)/)
})

test('all transcription stop commands specify Jitsi recording mode and transcription flag', () => {
  for (const match of stage.matchAll(/executeCommand\('stopRecording'([^)]*)\)/g)) {
    assert.match(match[1], /^,\s*'file',\s*true$/)
  }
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
  assert.doesNotMatch(stage, /!minutesSummaryEnabled && !minutesDisclosureRecorded/)
})

test('minutes panel auto-refreshes silently and cleans up its timer', () => {
  const start = stage.indexOf('async function openMinutesPanel')
  const close = stage.indexOf('async function closeMinutesPanel', start)
  const opening = stage.slice(start, close)
  const closing = stage.slice(close, stage.indexOf('\n}', close))

  assert.match(stage, /const MINUTES_REFRESH_INTERVAL_MS\s*=\s*5_000/)
  assert.match(opening, /startMinutesAutoRefresh\(\)/)
  assert.match(closing, /stopMinutesAutoRefresh\(\)/)
  assert.match(stage, /document\.hidden \|\| minutesLoading\.value \|\| minutesSummaryBusy\.value/)
  assert.match(stage, /void refreshMinutes\(true\)/)
  assert.match(stage, /@click="refreshMinutes\(\)"/)
  assert.match(stage, /onBeforeUnmount\(\(\) => \{\s*if \(sharingRecordingWindow[\s\S]*?stopMinutesAutoRefresh\(\)/)
  assert.match(stage, /if \(!silent\) \{\s*minutesLoading\.value = true/)
})

test('parseMinutesSummary extracts structured summary and todos with plain-text fallback', async () => {
  const fnStart = stage.indexOf('function parseMinutesSummary')
  const fnEnd = stage.indexOf('\nfunction stopMinutesAutoRefresh', fnStart)
  assert.ok(fnStart >= 0 && fnEnd > fnStart)
  const js = ts.transpileModule(`${stage.slice(fnStart, fnEnd)}\nexport { parseMinutesSummary };\n`, {
    compilerOptions: { module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2022 },
  }).outputText
  const { parseMinutesSummary } = await import(`data:text/javascript;base64,${Buffer.from(js).toString('base64')}`)

  assert.deepEqual(
    parseMinutesSummary(JSON.stringify({
      summary: '完成云纪要验收。',
      todos: ['整理周报', { task: '发送报告', owner: '罗科' }, { text: '跟进上线' }],
    })),
    { summary: '完成云纪要验收。', todos: ['整理周报', '发送报告（罗科）', '跟进上线'] },
  )
  assert.deepEqual(parseMinutesSummary('旧版纯文本纪要'), { summary: '旧版纯文本纪要', todos: [] })
  assert.deepEqual(parseMinutesSummary(''), { summary: '', todos: [] })
  assert.match(stage, /minutesSummaryText\.value = parsedSummary\.summary/)
  assert.match(stage, /<ol v-if="minutesSegments\.length"/)
})

test('participant disclosure names Bailian for both transcription and summary', () => {
  assert.match(stage, /语音转写与纪要总结将由阿里云百炼处理/)
  assert.doesNotMatch(stage, /DeepSeek/)
})
