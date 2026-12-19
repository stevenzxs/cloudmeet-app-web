const test = require('node:test')
const assert = require('node:assert/strict')
const fs = require('node:fs')
const path = require('node:path')
const vm = require('node:vm')
const ts = require('typescript')

const stage = fs.readFileSync(path.join(__dirname, '../src/components/MeetingStage.vue'), 'utf8')

function loadLiveDraftUtils() {
  const mod = { exports: {} }
  const source = fs.readFileSync(path.join(__dirname, '../src/utils/liveTranscriptDrafts.ts'), 'utf8')
  vm.runInNewContext(ts.transpileModule(source, {
    compilerOptions: { module: ts.ModuleKind.CommonJS },
  }).outputText, mod)
  return mod.exports
}

test('unwraps the nested data envelope emitted by Jitsi external_api.js', () => {
  const { unwrapTranscriptionChunk } = loadLiveDraftUtils()
  const unwrapped = unwrapTranscriptionChunk({
    data: { messageID: 'msg-9', unstable: '嵌套报文', final: '定稿', participant: { id: 'u9' } },
  })
  assert.equal(unwrapped.messageID, 'msg-9')
  assert.equal(unwrapped.final, '定稿')
  assert.equal(unwrapTranscriptionChunk({ messageID: 'flat-1', unstable: '平铺' }).messageID, 'flat-1')
  assert.equal(unwrapTranscriptionChunk(null), null)
})

test('detects only non-empty final chunks for immediate silent refresh', () => {
  const { hasFinalTranscript } = loadLiveDraftUtils()
  assert.equal(hasFinalTranscript({ final: '一句定稿。' }), true)
  assert.equal(hasFinalTranscript({ final: '   ' }), false)
  assert.equal(hasFinalTranscript({ unstable: '滚动中间片段' }), false)
  assert.equal(hasFinalTranscript({ stable: '稳定中间片段' }), false)
})

test('MeetingStage does not render flickering interim preview rows and only refreshes on final chunks', () => {
  assert.ok(!stage.includes('meeting-minutes-panel__live'))
  assert.ok(!stage.includes('liveDrafts'))
  assert.ok(!stage.includes('pruneLiveDrafts'))
  const handler = stage.slice(stage.indexOf('function handleTranscriptionChunk('), stage.indexOf('\n}', stage.indexOf('function handleTranscriptionChunk(')))
  assert.ok(handler.includes('hasFinalTranscript(chunk)'))
  assert.ok(handler.includes('scheduleFinalTranscriptRefresh()'))
})
