const test = require('node:test')
const assert = require('node:assert/strict')
const { readFileSync } = require('node:fs')
const { join } = require('node:path')

const api = readFileSync(join(__dirname, '../src/api/adminAiSettingsApi.ts'), 'utf8')
const view = readFileSync(join(__dirname, '../src/views/admin/AdminSettingsView.vue'), 'utf8')

test('service plan API exposes read and save contracts and excludes direct token', () => {
  assert.match(api, /servicePlan\??:\s*ServicePlanSettings/)
  assert.match(api, /saveServicePlan\(value: ServicePlanSettingsUpdate\)/)
  assert.match(api, /\/service-plan/)
  assert.doesNotMatch(api, /directToken/i)
})

test('settings view shows the service plan card and conditional safe fields', () => {
  assert.match(view, /会议纪要服务方案/)
  assert.match(view, /MEETING_MANAGEMENT/)
  assert.match(view, /BAILIAN/)
  assert.match(view, /asrWebSocketUrl/)
  assert.match(view, /summaryUrl/)
  assert.match(view, /minutesUrl/)
  assert.doesNotMatch(view, /directToken/i)
})

test('service plan card offers save plan and no clear-override action', () => {
  const card = view.split('<section class="settings-card provider-card service-plan-card">')[1]?.split('</section>')[0]
  assert.ok(card, 'service plan card should exist')
  assert.match(card, /保存方案/)
  assert.doesNotMatch(card, /清除管理后台覆盖/)
  assert.doesNotMatch(card, /@click="clearServicePlan"/)
})

test('unified settings contract is represented by one service-plan form and save operation', () => {
  const card = view.split('<section class="settings-card provider-card service-plan-card">')[1]?.split('</section>')[0]
  assert.ok(card, 'service plan card should exist')
  assert.match(api, /UnifiedAiSettingsUpdate/)
  assert.match(api, /saveUnified\(/)
  assert.match(card, /asrKey/)
  assert.match(card, /minutesKey/)
  assert.match(card, /saveUnifiedSettings/)
  assert.doesNotMatch(card, /directToken/i)
  const asrCard = view.split('<section class="settings-card provider-card">')[1]?.split('</section>')[0] ?? ''
  assert.doesNotMatch(asrCard, /saveAsr/)
  assert.match(asrCard, /clearProvider\('asr'\)/)
  const minutesCard = view.split('<section class="settings-card provider-card">')[2]?.split('</section>')[0] ?? ''
  assert.doesNotMatch(minutesCard, /saveMinutes/)
  assert.match(minutesCard, /clearProvider\('minutes'\)/)
})

test('settings view handles running-meeting conflicts without claiming the save succeeded', () => {
  assert.match(view, /409/)
  assert.match(view, /进行中/)
  assert.match(view, /servicePlan/)
})
