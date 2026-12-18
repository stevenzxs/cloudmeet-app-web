const test = require('node:test')
const assert = require('node:assert/strict')
const fs = require('node:fs')
const path = require('node:path')

test('JitsiFrame hides the redundant transcription-started toast without hiding error alerts', () => {
  const source = fs.readFileSync(path.join(__dirname, '../src/components/JitsiFrame.vue'), 'utf8')
  assert.match(source, /function syncJitsiUiOverrides\(\): void \{[\s\S]*?cloudmeet-jitsi-ui-overrides[\s\S]*?\[data-testid="dialog\.recording"\]\[role="status"\][\s\S]*?display:\s*none\s*!important/)
  assert.doesNotMatch(source, /data-testid="transcribing\.failed"[\s\S]*?display:\s*none/)
  assert.match(source, /syncIframeTheme\(\)\s*\n\s*syncJitsiUiOverrides\(\)/)
})

test('JitsiFrame disables recording and transcription voice notifications without muting join/chat sounds', () => {
  const source = fs.readFileSync(path.join(__dirname, '../src/components/JitsiFrame.vue'), 'utf8')
  for (const id of [
    'RECORDING_ON_SOUND',
    'RECORDING_OFF_SOUND',
    'TRANSCRIPTION_ON_SOUND',
    'TRANSCRIPTION_OFF_SOUND',
    'RECORDING_AND_TRANSCRIPTION_ON_SOUND',
    'RECORDING_AND_TRANSCRIPTION_OFF_SOUND',
  ]) {
    assert.ok(source.includes(`'${id}'`), `expected disabledSounds entry: ${id}`)
  }
  assert.match(source, /disabledSounds:\s*\[/)
  assert.doesNotMatch(source, /'JOINED_SOUND'|'LEFT_SOUND'|'CHAT_MESSAGE_RECEIVED_SOUND'/)
})
