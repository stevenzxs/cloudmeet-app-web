import assert from 'node:assert/strict'
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { pathToFileURL } from 'node:url'
import test from 'node:test'
import ts from 'typescript'

const authSource = readFileSync(new URL('../src/stores/auth.ts', import.meta.url), 'utf8')

async function loadAuthStore(profile) {
  const calls = []
  const dir = mkdtempSync(join(tmpdir(), 'auth-nickname-sync-'))
  try {
    writeFileSync(join(dir, 'package.json'), '{"type":"module"}')
    const source = authSource.replace("from 'vue'", "from './vue.js'")
      .replace("from '../api/authApi'", "from './authApi.js'")
      .replace("import { saveUser } from './user'", 'const { saveUser } = globalThis.__deps')
    writeFileSync(join(dir, 'auth.js'), ts.transpileModule(source, {
      compilerOptions: { module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2022 },
    }).outputText)
    writeFileSync(join(dir, 'vue.js'), 'export const ref = value => ({ value }); export const readonly = value => value;')
    writeFileSync(join(dir, 'authApi.js'), `export const authApi = {
      login: async () => (${JSON.stringify(profile)}),
      me: async () => (${JSON.stringify(profile)}),
      logout: async () => {},
    };`)
    globalThis.__deps = { saveUser: async name => { calls.push(name); return { name, userId: '0123456789abcdef' } } }
    const module = await import(`${pathToFileURL(join(dir, 'auth.js')).href}?case=${Math.random()}`)
    return { auth: module.useAuthStore(), calls }
  } finally {
    rmSync(dir, { recursive: true, force: true })
  }
}

test('approved login saves the profile Chinese name as the meeting nickname', async () => {
  const { auth, calls } = await loadAuthStore({
    id: 'u-1', account: 'member', englishName: 'Member', chineseName: '参会人',
    status: 'APPROVED', role: 'USER', createdAt: '2026-12-03T00:00:00Z',
  })

  await auth.login('member', 'secret')

  assert.deepEqual(calls, ['参会人'])
  assert.equal(auth.profile.value.chineseName, '参会人')
})

test('approved login with blank Chinese name does not overwrite nickname cache', async () => {
  const { auth, calls } = await loadAuthStore({
    id: 'u-2', account: 'member', englishName: 'Member', chineseName: '  ',
    status: 'APPROVED', role: 'USER', createdAt: '2026-12-03T00:00:00Z',
  })

  await auth.login('member', 'secret')

  assert.deepEqual(calls, [])
  assert.equal(auth.profile.value.chineseName, '  ')
})
