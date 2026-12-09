const test = require('node:test')
const assert = require('node:assert/strict')
const { readFileSync } = require('node:fs')
const { join } = require('node:path')

const source = readFileSync(join(__dirname, '../src/api/meetingApi.ts'), 'utf8')

test('minutes API reads and changes summary state with the meeting host key', () => {
  assert.match(source, /fetchMeetingMinutes\([\s\S]*?\/open\/desktop\/meetings\/\$\{roomName\}\/minutes/)
  assert.match(source, /setMeetingSummaryEnabled\([\s\S]*?\/minutes\/summary/)
  assert.match(source, /'X-Host-Key': hostKey/)
})

test('participant disclosure is recorded with the host key before summary may be enabled', () => {
  assert.match(source, /recordMeetingDisclosure\(/)
  assert.match(source, /\/minutes\/disclosure/)
  assert.match(source, /'X-Host-Key': hostKey/)
})
