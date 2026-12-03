import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'

test('enables Jitsi mobile browser joining', () => {
  const source = readFileSync(new URL('../src/components/JitsiFrame.vue', import.meta.url), 'utf8')
  assert.match(source, /MOBILE_APP_PROMO:\s*true/, 'Jitsi must present its mobile browser-join flow')
})
