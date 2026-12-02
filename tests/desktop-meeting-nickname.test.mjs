import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const read = (relativePath) => fs.readFileSync(path.join(root, relativePath), 'utf8')

test('desktop meeting dialogs prefer authenticated Chinese name and fall back to local nickname', () => {
  const desktop = read('src/views/DesktopHomeView.vue')
  assert.match(desktop, /const meetingNicknameDefault\s*=\s*computed\(/)
  assert.match(desktop, /auth\.profile\.value\?\.chineseName/)
  assert.match(desktop, /getUser\(\)\?\.name/)
  assert.match(desktop, /<CreateDialog[\s\S]*?:default-display-name="meetingNicknameDefault"/)
  assert.match(desktop, /<JoinDialog[\s\S]*?:default-display-name="meetingNicknameDefault"/)
})

test('dialog defaults are initialized on open and remain editable, while omitted prop preserves local behavior', () => {
  for (const file of ['src/components/CreateDialog.vue', 'src/components/JoinDialog.vue']) {
    const source = read(file)
    assert.match(source, /defaultDisplayName\?: string/)
    assert.match(source, /form\.displayName\s*=\s*props\.defaultDisplayName\s*\?\?\s*getUser\(\)\?\.name\s*\?\?\s*''/)
    assert.match(source, /v-model="form\.displayName"/)
    assert.match(source, /watch\(\s*\(\)\s*=>\s*props\.open/)
  }

  const web = read('src/views/HomeView.vue')
  assert.doesNotMatch(web, /default-display-name/)
})
