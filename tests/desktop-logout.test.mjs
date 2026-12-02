import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'

test('desktop home exposes a confirmed logout action below the service status', () => {
  const view = readFileSync(new URL('../src/views/DesktopHomeView.vue', import.meta.url), 'utf8')
  const status = view.indexOf('title="服务在线"')
  const logout = view.indexOf('aria-label="登出"')
  assert.ok(status >= 0 && logout > status)
  assert.match(view, /title="确认登出"/)
  assert.match(view, /await auth\.logout\(\)/)
  assert.match(view, /router\.replace\('\/login'\)/)
  assert.match(view, /catch \(error\)[\s\S]*logoutError\.value/)
})
