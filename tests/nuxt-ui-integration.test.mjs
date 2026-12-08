import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'

const source = (path) => readFileSync(new URL(path, import.meta.url), 'utf8')

test('Nuxt UI is registered through the official Vue/Vite integration', () => {
  const vite = source('../vite.config.ts')
  const main = source('../src/main.ts')
  const pkg = JSON.parse(source('../package.json'))

  assert.match(vite, /import\s+ui\s+from\s+['"]@nuxt\/ui\/vite['"]/) 
  assert.match(vite, /plugins:\s*\[[\s\S]*?vue\(\)[\s\S]*?ui\(\)/)
  assert.match(main, /\.use\(ui\)/)
  assert.ok(pkg.dependencies['@nuxt/ui'])
  assert.ok(pkg.dependencies.tailwindcss)
})

test('Tailwind utilities are enabled without globally applying Preflight to legacy pages', () => {
  const main = source('../src/nuxt-ui.css')

  assert.match(main, /@import\s+["']tailwindcss\/theme\.css["']/)
  assert.match(main, /@import\s+["']tailwindcss\/utilities\.css["']/)
  assert.match(main, /@import\s+["']@nuxt\/ui["']/)
  assert.match(main, /tailwindcss\/utilities\.css[^;]*source\(none\)/, 'Tailwind must not scan legacy views by default')
  assert.doesNotMatch(main, /@import\s+["']tailwindcss["']\s*;/)
  assert.match(main, /\.nuxt-ui-page/)
})

test('Nuxt UI usage is limited to the login and admin users routes', () => {
  const login = source('../src/views/LoginView.vue')
  const admin = source('../src/views/AdminUsersView.vue')
  const router = source('../src/router/index.ts')
  const desktop = source('../src/views/DesktopHomeView.vue')

  assert.match(login, /<U(?:Button|Input|Alert)\b/)
  assert.match(admin, /<U(?:Button|Input|Select|Table|Alert)\b/)
  assert.match(login, /nuxt-ui-page/)
  assert.match(admin, /nuxt-ui-page/)
  assert.match(router, /path:\s*['"]\/admin['"]/)
  assert.match(router, /path:\s*['"]users['"]/)
  assert.match(router, /name:\s*['"]admin-users['"]/) 
  assert.doesNotMatch(desktop, /nuxt-ui-page|<U(?:Button|Input|Alert)\b/)
})
