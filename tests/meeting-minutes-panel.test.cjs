const test = require('node:test')
const assert = require('node:assert/strict')
const { readFileSync } = require('node:fs')
const { join } = require('node:path')

const root = join(__dirname, '..')
const toolbar = readFileSync(join(root, 'src/components/CustomToolbar.vue'), 'utf8')
const stage = readFileSync(join(root, 'src/components/MeetingStage.vue'), 'utf8')

test('minutes toolbar entry is adjacent to polling and emits a dedicated event', () => {
  const template = toolbar.slice(toolbar.indexOf('<template>'))
  const polling = template.indexOf('v-if="!androidEmbed && tilePollingVisible"')
  const minutes = template.indexOf('v-if="!androidEmbed && minutesVisible"')
  assert.ok(polling >= 0 && minutes > polling)
  assert.ok(template.slice(polling, minutes).includes('轮询'))
  assert.match(toolbar, /'minutes-panel-toggle': \[\]/)
})

test('minutes panel is gated by current moderator and disappears on demotion', () => {
  assert.ok(stage.includes(':minutes-visible="minutesControlsVisible"'))
  assert.ok(stage.includes('@minutes-panel-toggle="toggleMinutesPanel"'))
  assert.ok(stage.includes('v-if="minutesPanelOpen && minutesControlsVisible"'))
  assert.match(stage, /const minutesControlsVisible = computed\([\s\S]*?\(props\.mode === 'web' \|\| props\.mode === 'desktop'\)[\s\S]*?status\.value === 'joined'[\s\S]*?localModerator\.value[\s\S]*?Boolean\(jitsiApi\.value\)/)
  assert.ok(stage.includes(':recording-available="hostMediaControlsVisible"'))
  assert.ok(stage.includes(':tile-polling-visible="hostMediaControlsVisible"'))
  assert.match(stage, /const hostMediaControlsVisible = computed\(\s*\(\) => props\.mode === 'desktop'/)
  for (const action of ['refreshMinutes', 'toggleMinutesSummary', 'openMinutesPanel']) {
    const body = stage.slice(stage.indexOf(`function ${action}`), stage.indexOf('\n}', stage.indexOf(`function ${action}`)))
    assert.ok(body.includes('minutesControlsVisible.value'), `${action} must require minutes visibility`)
  }
  assert.match(stage, /function toggleMinutesPanel\(\): void \{\s*if \(minutesPanelOpen\.value\) void closeMinutesPanel\(\)\s*else void openMinutesPanel\(\)/)
  assert.match(stage, /watch\(minutesControlsVisible, \(visible\) => \{[\s\S]*?if \(!visible\) void closeMinutesPanel\(\)/)
})

test('minutes panel exposes refresh, scoped font sizing and transcript status without the broadcast footer notice', () => {
  for (const text of ['刷新纪要', '纪要字号', '转写内容仅供本场主持人查看', '会议期间仅向当前主持人展示']) {
    assert.ok(stage.includes(text), `expected panel text: ${text}`)
  }
  assert.ok(!stage.includes('我已向全体参会者说明'))
  assert.ok(!stage.includes('已向全体参会者广播云纪要与转写启用通知'))
})

test('minutes panel shows service summary state and pause/resume actions', () => {
  assert.ok(stage.includes('fetchMeetingMinutes(props.roomName, hostKey.value)'))
  assert.ok(stage.includes('setMeetingSummaryEnabled(props.roomName, hostKey.value'))
  assert.ok(stage.includes('纪要总结已暂停'))
  assert.ok(stage.includes('纪要总结已开启'))
  assert.ok(stage.includes('停止总结'))
  assert.ok(stage.includes('继续总结'))
  assert.ok(stage.includes('不影响语音转写'))
  assert.ok(!stage.includes('总结调度'))
  assert.ok(!stage.includes('!minutesSummaryEnabled && !minutesDisclosureRecorded'))
})

test('minutes scheduling toggle does not wait for or start Jitsi transcription', () => {
  const start = stage.indexOf('async function toggleMinutesSummary()')
  const end = stage.indexOf('\nasync function openMinutesPanel()', start)
  const toggle = stage.slice(start, end)

  assert.ok(toggle.includes('await setMeetingSummaryEnabled(props.roomName, hostKey.value, enable)'))
  assert.ok(!toggle.includes('waitForTranscriptionStatus'))
  assert.ok(!toggle.includes("executeCommand('startRecording'"))
  assert.ok(!toggle.includes("executeCommand('stopRecording'"))
})
