const test = require('node:test')
const assert = require('node:assert/strict')
const fs = require('node:fs')
const path = require('node:path')
const vm = require('node:vm')
const ts = require('typescript')

const stage = fs.readFileSync(path.join(__dirname, '../src/components/MeetingStage.vue'), 'utf8')

function loadGroupingUtils() {
  const mod = { exports: {} }
  const source = fs.readFileSync(path.join(__dirname, '../src/utils/transcriptGrouping.ts'), 'utf8')
  vm.runInNewContext(ts.transpileModule(source, {
    compilerOptions: { module: ts.ModuleKind.CommonJS },
  }).outputText, mod)
  return mod.exports
}

test('keeps one continuous paragraph per speaker across full stops and long pauses', () => {
  const { mergeTranscriptFragments } = loadGroupingUtils()
  const base = Date.parse('2026-12-19T08:40:04.000Z')
  const seg = (ms, text, speakerId = 'u1', speakerName = speakerId) => ({
    timestamp: new Date(base + ms).toISOString(), text, speakerId, speakerName,
  })
  const merged = mergeTranscriptFragments([
    seg(0, '这次会议做好提出明确要求'),
    seg(5000, '中共中央总书记国家主席，中央军委主席习近平对各好。'),
    seg(60000, '习近平指出'),
    seg(65000, '2027年三农工作要以新时代中国特色社会主义思想为指导，'),
  ])
  assert.equal(merged.length, 1)
  assert.equal(merged[0].text, '这次会议做好提出明确要求，中共中央总书记国家主席，中央军委主席习近平对各好。习近平指出，2027年三农工作要以新时代中国特色社会主义思想为指导，')
  assert.equal(merged[0].timestamp, new Date(base).toISOString())
})

test('starts a new paragraph only when the speaker changes', () => {
  const { mergeTranscriptFragments } = loadGroupingUtils()
  const base = Date.parse('2026-12-19T08:40:04.000Z')
  const seg = (ms, text, speakerId, speakerName = speakerId) => ({
    timestamp: new Date(base + ms).toISOString(), text, speakerId, speakerName,
  })
  const merged = mergeTranscriptFragments([
    seg(0, '我先说第一句', 'u1', '张三'),
    seg(300, '我补充一点。', 'u1', '张三'),
    seg(600, '我不同意这个看法，', 'u2', '李四'),
    seg(900, '理由如下：', 'u2', '李四'),
    seg(1200, '我再回应一下。', 'u1', '张三'),
  ])
  assert.equal(JSON.stringify(merged.map((item) => [item.speakerName, item.text])), JSON.stringify([
    ['张三', '我先说第一句，我补充一点。'],
    ['李四', '我不同意这个看法，理由如下：'],
    ['张三', '我再回应一下。'],
  ]))
})

test('MeetingStage renders grouped segments without a blinking recognizing hint', () => {
  assert.ok(stage.includes("from '../utils/transcriptGrouping'"))
  assert.ok(stage.includes('v-for="(segment, index) in groupedSummarizedSegments"'))
  assert.ok(stage.includes('v-for="(segment, index) in groupedPendingSegments"'))
  assert.ok(!stage.includes('meeting-minutes-panel__live-hint'))
  assert.ok(!stage.includes('minutes-live-pulse'))
  assert.ok(!stage.includes('识别中…'))
})
