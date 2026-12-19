const test = require('node:test')
const assert = require('node:assert/strict')
const fs = require('node:fs')
const path = require('node:path')
const vm = require('node:vm')
const ts = require('typescript')

function loadAutoScrollUtils() {
  const mod = { exports: {} }
  const source = fs.readFileSync(path.join(__dirname, '../src/utils/minutesAutoScroll.ts'), 'utf8')
  vm.runInNewContext(ts.transpileModule(source, {
    compilerOptions: { module: ts.ModuleKind.CommonJS },
  }).outputText, mod)
  return mod.exports
}

test('isNearScrollBottom detects bottom, threshold and non-overflowing lists', () => {
  const { isNearScrollBottom } = loadAutoScrollUtils()
  assert.equal(isNearScrollBottom({ scrollTop: 300, clientHeight: 200, scrollHeight: 500 }), true)
  assert.equal(isNearScrollBottom({ scrollTop: 260, clientHeight: 200, scrollHeight: 500 }), true, 'within 48px threshold')
  assert.equal(isNearScrollBottom({ scrollTop: 100, clientHeight: 200, scrollHeight: 500 }), false, 'user scrolled up')
  assert.equal(isNearScrollBottom({ scrollTop: 0, clientHeight: 200, scrollHeight: 150 }), true, 'shorter than viewport')
})

test('minutes transcript list binds follow-scroll on refresh and panel open', () => {
  const stage = fs.readFileSync(path.join(__dirname, '../src/components/MeetingStage.vue'), 'utf8')
  assert.match(stage, /<div[^>]*ref="minutesTranscriptEl"[^>]*@scroll\.passive="onMinutesTranscriptScroll"/)
  assert.match(stage, /function onMinutesTranscriptScroll\(\): void \{[\s\S]*?isNearScrollBottom\(el\)/)
  assert.match(stage, /async function scrollMinutesTranscriptToBottom\(force = false\): Promise<void> \{[\s\S]*?await nextTick\(\)[\s\S]*?el\.scrollTop = el\.scrollHeight/)
  const refreshBody = stage.slice(stage.indexOf('async function refreshMinutes'), stage.indexOf('async function toggleMinutesSummary'))
  assert.match(refreshBody, /minutesSegments\.value = page[\s\S]*?void scrollMinutesTranscriptToBottom\(\)/)
  const openBody = stage.slice(stage.indexOf('async function openMinutesPanel'), stage.indexOf('async function startMinutesTranscription'))
  assert.match(openBody, /minutesFollowBottom\.value = true[\s\S]*?void scrollMinutesTranscriptToBottom\(true\)/)
})
