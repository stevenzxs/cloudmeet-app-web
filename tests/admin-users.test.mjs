import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'

const source = (path) => readFileSync(new URL(path, import.meta.url), 'utf8')

test('status filter select never uses an empty-string option value (reka-ui rejects it)', () => {
  const view = source('../src/views/AdminUsersView.vue')
  assert.doesNotMatch(view, /\{\s*label:\s*['"]全部状态['"]\s*,\s*value:\s*['"]{2}\s*\}/)
})

test('admin API uses the exact server routes and query contract', () => {
  const api = source('../src/api/adminUsersApi.ts')
  for (const route of ['/admin/users', '/approve', '/reject', '/disable', '/enable']) {
    assert.ok(api.includes(route), `missing route ${route}`)
  }
  for (const parameter of ['status', 'q', 'page', 'size']) assert.match(api, new RegExp(parameter))
  assert.match(api, /createUser/)
  assert.match(api, /temporaryPassword/)
  assert.match(api, /post/)
  assert.match(api, /repeatSubmit:\s*false/)
})

test('admin route refreshes identity and redirects non-admin profiles', () => {
  const router = source('../src/router/index.ts')
  const guards = source('../src/router/guards.ts')
  assert.match(router, /path:\s*['"]\/admin['"]/)
  assert.match(router, /name:\s*['"]admin-users['"]/)
  assert.match(router, /requiresAdmin/)
  assert.match(guards, /requiresAdmin/)
  assert.match(guards, /refreshCurrentUser/)
  assert.match(guards, /role\s*===?\s*['"]ADMIN['"]|role\s*!==?\s*['"]ADMIN['"]|role\s*!==?\s*'ADMIN'/)
})

test('admin page confirms actions and does not optimistically mutate statuses', () => {
  const view = source('../src/views/AdminUsersView.vue')
  for (const action of ['approveUser', 'rejectUser', 'disableUser', 'enableUser']) {
    assert.match(source('../src/api/adminUsersApi.ts'), new RegExp(action))
  }
  assert.doesNotMatch(view, /window\.confirm\(/)
  assert.match(view, /ConfirmDialog/)
  assert.match(view, /await\s+loadUsers|await\s+refreshUsers|await\s+fetchUsers/)
  assert.match(view, /role="alert"|aria-live/)
  assert.match(view, /handleAuthorizationFailure\(cause\)/)
  assert.match(view, /onBeforeUnmount\(\(\)\s*=>\s*\{[\s\S]*?disposed\s*=\s*true/)
  assert.match(view, /if \(disposed \|\| sequence !== requestSequence\) return/)
})

test('admin password actions call the password endpoints with encoded IDs', () => {
  const api = source('../src/api/adminUsersApi.ts')
  assert.match(api, /reset-password/)
  assert.match(api, /setPassword/)
  assert.match(api, /\/password`/)
  assert.match(api, /encodeURIComponent\(id\)/)
})

test('admin actions are confirmed in-app and password actions have one-time and eight-character UI', () => {
  const view = source('../src/views/AdminUsersView.vue')
  assert.match(view, /<ConfirmDialog/)
  assert.match(view, /resetPassword\(user\)/)
  assert.match(view, /setPassword\(\)/)
  assert.match(view, /仅显示这一次/)
  assert.match(view, /value\.length >= 8/)
  assert.match(view, /aria-label="重置密码"/)
  assert.match(view, /aria-label="修改密码"/)
})

test('temporary password is one-time UI state and cleared on dismissal and unmount', () => {
  const view = source('../src/views/AdminUsersView.vue')
  assert.match(view, /temporaryPassword/)
  assert.match(view, /dismissTemporaryPassword|clearTemporaryPassword/)
  assert.match(view, /onBeforeUnmount/)
  assert.match(view, /temporaryPassword\.value\s*=\s*''/)
  assert.doesNotMatch(view, /localStorage|sessionStorage/)
})

test('admin form requires account and both display names without making names unique', () => {
  const view = source('../src/views/AdminUsersView.vue')
  for (const field of ['account', 'englishName', 'chineseName']) {
    assert.match(view, new RegExp(`name=["']${field}["']`))
    assert.match(view, new RegExp(`${field}[^\\n]{0,100}required|required[^\\n]{0,100}${field}`, 'i'))
  }
  assert.doesNotMatch(view, /unique.*(?:englishName|chineseName)|(?:englishName|chineseName).*unique/i)
})
