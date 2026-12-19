const test = require('node:test')
const assert = require('node:assert/strict')
const { readFileSync } = require('node:fs')
const { join } = require('node:path')

const root = join(__dirname, '..')
const toolbar = readFileSync(join(root, 'src/components/CustomToolbar.vue'), 'utf8')
const stage = readFileSync(join(root, 'src/components/MeetingStage.vue'), 'utf8')

test('meeting stage preloads external_api.js in parallel with host token and avoids heavy CJK webfont', () => {
  const main = readFileSync(join(root, 'src/main.ts'), 'utf8')
  assert.ok(!main.includes('@fontsource-variable/noto-sans-sc'))
  assert.ok(stage.includes('if (!needsJoin.value) void loadExternalApi().catch(() => undefined)'))
  assert.ok(stage.indexOf('void loadExternalApi()') < stage.indexOf('void acquireHostToken()'))
})

test('minutes toolbar button highlights while panel is open and panel opens immediately without busy gate', () => {
  assert.ok(stage.includes(':minutes-open="minutesPanelOpen && minutesControlsVisible"'))
  assert.ok(toolbar.includes('minutesOpen?: boolean'))
  assert.ok(toolbar.includes(":class=\"{ 'toolbar-btn--on': minutesOpen }\""))
  assert.ok(toolbar.includes(":aria-pressed=\"minutesOpen\""))
  const openFn = stage.slice(stage.indexOf('async function openMinutesPanel()'), stage.indexOf('async function startMinutesTranscription'))
  assert.ok(!openFn.split('\n')[1].includes('minutesSummaryBusy.value'), 'open must not be blocked by previous close busy state')
  assert.ok(openFn.indexOf('minutesPanelOpen.value = true') < openFn.indexOf('await recordMeetingDisclosure'), 'panel opens immediately before async disclosure')
})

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
    const body = stage.slice(stage.indexOf(`function ${action}(`), stage.indexOf('\n}', stage.indexOf(`function ${action}(`)))
    assert.ok(body.includes('minutesControlsVisible.value'), `${action} must require minutes visibility`)
  }
  assert.match(stage, /function toggleMinutesPanel\(\): void \{\s*if \(minutesPanelOpen\.value\) void closeMinutesPanel\(\)\s*else void openMinutesPanel\(\)/)
  assert.match(stage, /watch\(minutesControlsVisible, \(visible\) => \{[\s\S]*?if \(!visible\) void closeMinutesPanel\(\)/)
})

test('transcript rows render without horizontal divider borders', () => {
  const ruleStart = stage.indexOf('.meeting-minutes-panel__transcript li {')
  const rule = stage.slice(ruleStart, stage.indexOf('}', ruleStart))
  assert.ok(ruleStart >= 0)
  assert.ok(!rule.includes('border-bottom'), 'transcript rows should not draw horizontal divider lines')
  assert.ok(!stage.includes('.meeting-minutes-panel__live li'))
})

test('minutes panel keeps scoped font sizing without the manual refresh or disclosure line', () => {
  assert.ok(stage.includes('纪要字号'))
  assert.ok(!stage.includes('刷新纪要'))
  assert.ok(!stage.includes('meeting-minutes-panel__disclosure'))
  assert.ok(!stage.includes('会议期间仅向当前主持人展示；转写内容仅供本场主持人查看。'))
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

test('minutes panel uses shared theme variables instead of hardcoded dark colors', () => {
  const start = stage.indexOf('.meeting-minutes-panel {')
  const panelCss = stage.slice(start, stage.indexOf('.meeting-stage--mobile-browser .meeting-minutes-panel'))
  assert.ok(panelCss.includes('background: var(--panel-solid)'))
  assert.ok(panelCss.includes('color: var(--text-hi)'))
  assert.ok(panelCss.includes('border-bottom: 1px solid var(--line)'))
  assert.ok(panelCss.includes('background: var(--bg-2)'))
  assert.ok(!panelCss.includes('#141414'))
  assert.ok(!panelCss.includes('--text-primary'))
  assert.ok(!panelCss.includes('rgba(255,255,255'))
})

test('in-meeting summary card interleaves after covered segments, shows update time, and scrolls into view on toggle', () => {
  assert.ok(stage.includes('aria-label="会中总结"'))
  assert.ok(stage.includes('<h3>会中总结</h3>'))
  assert.ok(!stage.includes('aria-label="会议纪要"'))
  assert.ok(stage.includes('toggleMinutesSummaryCard'))
  assert.ok(stage.includes('formattedMinutesSummaryTime'))
  assert.ok(stage.includes('minutes.updatedAt'))
  assert.ok(stage.includes('minutes.lastSegmentAt'))
  assert.ok(stage.includes('{{ segment.speakerName || segment.speakerId }}'))
  assert.ok(stage.indexOf('v-for="(segment, index) in groupedSummarizedSegments"') < stage.indexOf('ref="minutesSummaryCardEl"'))
  assert.ok(stage.indexOf('ref="minutesSummaryCardEl"') < stage.indexOf('v-for="(segment, index) in groupedPendingSegments"'))
  const headerCss = stage.slice(stage.indexOf('.meeting-minutes-panel__summary-header {'))
  assert.ok(!headerCss.slice(0, 400).includes('position: sticky'))
  assert.match(stage, /\.meeting-minutes-panel__summary-card \{[^}]*border-radius: 8px;/)
  assert.match(stage, /function toggleMinutesSummaryCard\(\): void \{[\s\S]*?card\.offsetTop - body\.offsetTop/)
})

test('minutes panel shrinks the Jitsi stage width instead of overflowing with a right margin', () => {
  const override = stage.slice(stage.indexOf('@media (min-width: 581px)'))
  const jitsiRule = override.slice(override.indexOf('.meeting-stage__jitsi'), override.indexOf('}', override.indexOf('.meeting-stage__jitsi')))
  assert.ok(jitsiRule.includes('width: calc(100% - 315px)'), 'column flex item with width:100% needs an explicit narrower width, not margin-right')
  assert.ok(!jitsiRule.includes('margin-right: 315px'))
  assert.match(override, /\.meeting-stage--minutes-open[^{]*\.meeting-stage__polling \{ right: 315px; \}/)
  assert.match(override, /\.meeting-stage--minutes-open[^{]*\.meeting-subject-banner \{ left: calc\(\(100% - 315px\) \/ 2\); max-width: calc\(100% - 315px - 32px\); \}/)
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
