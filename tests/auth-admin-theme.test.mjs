import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'

const source = (path) => readFileSync(new URL(path, import.meta.url), 'utf8')

test('login and admin Nuxt UI surfaces use scoped shared theme colors', () => {
  const login = source('../src/views/LoginView.vue')
  const admin = source('../src/views/AdminUsersView.vue')
  const requiredTokens = ['--bg-0', '--panel-solid', '--text-hi', '--text-mid', '--line', '--accent']

  for (const [page, name] of [[login, 'login'], [admin, 'admin']]) {
    const styles = page.slice(page.indexOf('<style'))
    assert.ok(styles.includes('var(--'), `${name} styles should use shared theme variables`)
    for (const token of requiredTokens) assert.ok(styles.includes(token), `${name} styles should use ${token}`)
    assert.match(page, /class="nuxt-ui-page[^\"]*"/, `${name} should opt into Nuxt UI page styles`)
    for (const lightOnlyColor of ['#f4f5f1', '#172b28', '#dce5df', '#176b4e', '#66746f']) {
      assert.ok(!styles.toLowerCase().includes(lightOnlyColor), `${name} styles should not retain light-only color ${lightOnlyColor}`)
    }
  }
})

test('global theme initializes before route content and persists across visits', () => {
  const main = source('../src/main.ts')
  const theme = source('../src/utils/theme.ts')
  assert.match(main, /getStoredTheme\(\)/)
  assert.match(main, /setGlobalTheme\(initialTheme\);[\s\S]*?createApp\(App\)/)
  assert.match(theme, /THEME_STORAGE_KEY\s*=\s*['"]cloudmeet-theme['"]/) 
  assert.match(theme, /root\.setAttribute\(['"]data-theme['"],\s*theme\)/)
})
