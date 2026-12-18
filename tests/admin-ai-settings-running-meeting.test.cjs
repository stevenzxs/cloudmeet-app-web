const test = require('node:test')
const assert = require('node:assert/strict')
const fs = require('node:fs')
const path = require('node:path')

test('admin AI settings view does not block saving or clearing during running meetings', () => {
  const source = fs.readFileSync(path.join(__dirname, '../src/views/admin/AdminSettingsView.vue'), 'utf8')
  assert.ok(!source.includes('isRunningMeetingConflict'))
  assert.ok(!source.includes('当前有进行中的视频会议，暂时不能修改或清除服务方案'))
  assert.ok(!source.includes('禁止保存或清除任何 AI 配置'))
  assert.match(source, /error\.value = cause instanceof Error \? cause\.message : '保存服务方案失败'/)
})
