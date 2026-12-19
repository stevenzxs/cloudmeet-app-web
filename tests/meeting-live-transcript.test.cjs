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

test('consecutive partial chunks for one utterance update a single live draft in place', () => {
  const { applyTranscriptionChunk } = loadLiveDraftUtils()
  let drafts = []
  for (const [index, text] of ['华为致力', '于数数', '世界带'].entries()) {
    const result = applyTranscriptionChunk(drafts, {
      messageID: 'msg-1',
      participant: { id: 'user-a', name: '张三' },
      unstable: text,
    }, 1000 + index * 500)
    drafts = result.drafts
    assert.equal(result.finalized, false)
  }
  assert.equal(drafts.length, 1)
  assert.equal(drafts[0].id, 'msg-1')
  assert.equal(drafts[0].text, '世界带')
  assert.equal(drafts[0].speakerName, '张三')
})

test('unwraps the nested data envelope emitted by Jitsi external_api.js', () => {
  const { unwrapTranscriptionChunk } = loadLiveDraftUtils()
  const unwrapped = unwrapTranscriptionChunk({
    data: { messageID: 'msg-9', unstable: '嵌套报文', participant: { id: 'u9', name: '王五' } },
  })
  assert.equal(unwrapped.messageID, 'msg-9')
  assert.equal(unwrapped.unstable, '嵌套报文')
  assert.equal(unwrapTranscriptionChunk({ messageID: 'flat-1', unstable: '平铺' }).messageID, 'flat-1')
  assert.equal(unwrapTranscriptionChunk(null), null)
})

test('final chunk clears the matching live draft and signals finalized', () => {
  const { applyTranscriptionChunk } = loadLiveDraftUtils()
  let drafts = applyTranscriptionChunk([], {
    messageID: 'msg-1', participant: { id: 'user-a', name: '张三' }, unstable: '世界带',
  }, 1000).drafts
  drafts = applyTranscriptionChunk(drafts, {
    messageID: 'msg-2', participant: { id: 'user-b', name: '李四' }, stable: '第二句',
  }, 1100).drafts

  const result = applyTranscriptionChunk(drafts, {
    messageID: 'msg-1', participant: { id: 'user-a', name: '张三' }, final: '华为致力于把数字世界带入每个人。',
  }, 1200)

  assert.equal(result.finalized, true)
  assert.equal(result.drafts.length, 1)
  assert.equal(result.drafts[0].id, 'msg-2')
})

test('blank chunks are ignored and stale drafts expire', () => {
  const { applyTranscriptionChunk, pruneLiveDrafts, LIVE_DRAFT_TTL_MS } = loadLiveDraftUtils()
  let drafts = applyTranscriptionChunk([], { messageID: 'msg-1', unstable: '   ' }, 1000).drafts
  assert.equal(drafts.length, 0)
  drafts = applyTranscriptionChunk([], { messageID: 'msg-1', unstable: '正在说' }, 1000).drafts
  assert.equal(pruneLiveDrafts(drafts, 1000 + LIVE_DRAFT_TTL_MS - 1).length, 1)
  assert.equal(pruneLiveDrafts(drafts, 1000 + LIVE_DRAFT_TTL_MS + 1).length, 0)
})

test('MeetingStage wires live drafts into transcriptionChunkReceived with cleanup and debounced refresh', () => {
  assert.ok(stage.includes("from '../utils/liveTranscriptDrafts'"))
  assert.ok(stage.includes("on('transcriptionChunkReceived'"))
  assert.ok(stage.includes('v-for="draft in liveDrafts"'))
  assert.ok(stage.includes('scheduleFinalTranscriptRefresh'))
  assert.ok(stage.includes('clearLiveDraftTimers()'))
  assert.ok(stage.includes('meetingApiListenerCleanups.push(clearLiveDraftTimers)'))
  const closeBody = stage.slice(stage.indexOf('async function closeMinutesPanel()'), stage.indexOf('function toggleMinutesPanel()'))
  assert.ok(closeBody.includes('clearLiveDraftTimers()'))
})
