import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'

const source = (path) => readFileSync(new URL(path, import.meta.url), 'utf8')

test('invite web action targets mobile route and preserves room and subject', () => {
  const invite = source('../src/views/InviteView.vue')
  assert.match(invite, /name:\s*['"]mobile-meeting['"]|path:\s*['"]\/mobile['"]/)
  assert.match(invite, /query:[\s\S]*?roomName|query:[\s\S]*?room:/)
  assert.match(invite, /subject/)
  assert.match(invite, /router\.push\(webJoinRoute\.value\)/)
  assert.match(invite, /buildDesktopMeetingLink/)
  assert.match(invite, /重新打开桌面端/)
})

test('mobile route is authenticated and maps room and subject query values', () => {
  const router = source('../src/router/index.ts')
  const guards = source('../src/router/guards.ts')
  assert.match(router, /path:\s*['"]\/mobile['"][\s\S]{0,500}name:\s*['"]mobile-meeting['"]/)
  assert.match(router, /path:\s*['"]\/mobile['"][\s\S]{0,500}requiresAuth:\s*true/)
  assert.match(router, /path:\s*['"]\/mobile['"][\s\S]{0,500}route\.query\.room/)
  assert.match(router, /path:\s*['"]\/mobile['"][\s\S]{0,500}route\.query\.subject/)
  assert.match(guards, /redirect:\s*to\.fullPath/)
})

test('mobile view validates room and requires cached nickname before mounting meeting stage', () => {
  const view = source('../src/views/MobileMeetingView.vue')
  assert.match(view, /sanitizeMeetingId/)
  assert.match(view, /length\s*!==?\s*9/)
  assert.match(view, /getUser\(\)/)
  assert.match(view, /getUser\(\)\?\.name\.trim\(\)/)
  assert.match(view, /v-if="[^"]*(valid|ready)[^"]*"[\s\S]*?<MeetingStage/)
  assert.match(view, /mobile-browser-join/)
})

test('mobile browser join setting is scoped through MeetingStage to Jitsi config', () => {
  const stage = source('../src/components/MeetingStage.vue')
  const frame = source('../src/components/JitsiFrame.vue')
  assert.match(stage, /mobileBrowserJoin\??:\s*boolean/)
  assert.match(stage, /:mobile-browser-join="props\.mobileBrowserJoin"/)
  assert.match(frame, /mobileBrowserJoin\??:\s*boolean/)
  assert.match(frame, /disableDeepLinking:\s*true/)
  assert.match(frame, /props\.mobileBrowserJoin[\s\S]{0,120}disableDeepLinking/)
})

test('mobile browsers on the generic meeting route redirect to the mobile meeting flow', () => {
  const guards = source('../src/router/guards.ts')
  const util = source('../src/utils/mobileBrowser.ts')
  assert.match(util, /export function isMobileBrowser/)
  assert.match(util, /Android\|webOS\|iPhone/)
  assert.match(guards, /import \{ isMobileBrowser \} from '\.\.\/utils\/mobileBrowser'/)
  assert.match(guards, /to\.name === 'meeting' && isMobileBrowser\(\)/)
  assert.match(guards, /name: 'mobile-meeting'/)
  assert.match(guards, /room: String\(to\.params\.roomName/)
  assert.match(guards, /subject: typeof to\.query\.subject === 'string'/)
})
