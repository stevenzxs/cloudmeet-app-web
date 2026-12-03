import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'

const source = (path) => readFileSync(new URL(path, import.meta.url), 'utf8')

test('auth API uses same-origin paths and includes HTTP-only session cookies', () => {
  const api = source('../src/api/authApi.ts')
  assert.match(api, /\/auth\/register/)
  assert.match(api, /\/auth\/login/)
  assert.match(api, /\/auth\/logout/)
  assert.match(api, /\/auth\/me/)
  assert.doesNotMatch(api, /csrfHeaders|\/auth\/csrf/)
  assert.doesNotMatch(api, /localStorage|sessionStorage/)
})

test('shared API client attaches the readable CSRF cookie to every unsafe request', () => {
  const request = source('../src/api/request.ts')
  assert.match(request, /X-XSRF-TOKEN/)
  assert.match(request, /service\.get<\{\s*token:\s*string\s*\}>\(['"]\/auth\/csrf['"]\)/)
  assert.match(request, /if \(!headers\.has\(['"]X-XSRF-TOKEN['"]\)\)/)
  assert.match(request, /headers\.set\(['"]X-XSRF-TOKEN['"],\s*token\)/)
  assert.doesNotMatch(request, /let csrfToken: string \| null/)
  assert.match(request, /\['post',\s*'put',\s*'patch',\s*'delete'\]/)
})

test('registration UI requires unique account, password, English name and Chinese name', () => {
  const view = source('../src/views/RegisterView.vue')
  for (const field of ['username', 'password', 'englishName', 'chineseName']) {
    assert.match(view, new RegExp(`name=["']${field}["']`), `missing ${field} input`)
    assert.match(view, new RegExp(`${field}[^\\n]{0,100}required|required[^\\n]{0,100}${field}`, 'i'), `${field} must be required`)
  }
  assert.match(view, /pending|待.*审批/i)
})

test('login, pending approval, and current-user state are explicit without persisting credentials', () => {
  const login = source('../src/views/LoginView.vue')
  const pending = source('../src/views/PendingApprovalView.vue')
  const store = source('../src/stores/auth.ts')
  assert.match(login, /name=["']username["']/)
  assert.match(login, /name=["']password["']/)
  assert.match(pending, /审批|批准|等待/)
  assert.match(store, /refreshCurrentUser\s*\(/)
  assert.doesNotMatch(store, /localStorage|sessionStorage|document\.cookie/)
  assert.doesNotMatch(login, /localStorage|sessionStorage|document\.cookie/)
  assert.match(login, /route\.query\.redirect[^\n]*:\s*['"]\/desktop['"]/, 'login without a redirect should land on desktop home')
  assert.doesNotMatch(source('../src/api/authApi.ts'), /password[^\n]*(localStorage|sessionStorage)/i)
})

test('router exposes auth routes and protects meeting routes pending current-user refresh', () => {
  const router = source('../src/router/index.ts')
  const guards = source('../src/router/guards.ts')
  assert.match(router, /\/login/)
  assert.match(router, /\/register/)
  assert.match(router, /\/pending-approval/)
  assert.match(router, /beforeEach|guards/)
  assert.match(guards, /refreshCurrentUser/)
  assert.match(guards, /approved|APPROVED/)
  assert.match(guards, /requiresAuth/)
  assert.match(router, /meta: \{ requiresAuth: true \}/)
})

test('router sends unauthenticated home visits to login and authenticated login visits home', () => {
  const guards = source('../src/router/guards.ts')
  assert.match(guards, /to\.name\s*===?\s*['"]login['"]/)
  assert.match(guards, /profile\?\.status\s*===\s*['"]APPROVED['"][\s\S]*?name:\s*['"]home['"]/) 
  assert.match(guards, /name:\s*['"]login['"],[\s\S]*?redirect:\s*to\.fullPath/)
})

test('invite page offers mobile web join through login while preserving room and subject', () => {
  const invite = source('../src/views/InviteView.vue')
  assert.match(invite, /name:\s*['"]mobile-meeting['"]/)
  assert.match(invite, /query:[\s\S]*?subject/)
  assert.match(invite, /query:[\s\S]*?room:/)
  assert.match(invite, /router\.push\(webJoinRoute\.value\)/)
  assert.match(invite, /网页端/)
  assert.match(invite, /重新打开桌面端/)
})

test('web invite meeting stage auto-joins with local nickname and shows password-only gate', () => {
  const router = source('../src/router/index.ts')
  const view = source('../src/views/MeetingView.vue')
  const stage = source('../src/components/MeetingStage.vue')
  assert.match(router, /inviteJoin/)
  assert.match(view, /inviteJoin/)
  assert.match(stage, /inviteJoin/)
  assert.match(stage, /getUser\(\)\?\.name/)
  assert.match(stage, /inviteJoin[\s\S]{0,300}submitJoin/)
  assert.match(stage, /v-if="!inviteJoin[\s\S]{0,200}gate-name/)
  assert.match(stage, /inviteJoin[\s\S]{0,300}joinPassword/)
  assert.match(stage, /inviteJoin[\s\S]{0,300}checkJoinMeeting/)
  assert.match(stage, /if \(props\.inviteJoin\)[\s\S]{0,80}prepareInviteJoin/)
  assert.match(stage, /message === ['"]请输入会议密码['"]/)
  assert.match(stage, /needsJoin && \(inviteJoin \|\| mobileBrowserJoin \|\| !errorMsg\)/)
  assert.match(stage, /\(inviteJoin \|\| mobileBrowserJoin\) && errorMsg[\s\S]{0,100}role="alert"/)
})

test('explicit logout navigates to login with an Electron logout marker', () => {
  const view = source('../src/views/DesktopHomeView.vue')
  assert.match(view, /await auth\.logout\(\)[\s\S]*?router\.replace\(['"]\/login\?logout=1['"]\)/)
})
