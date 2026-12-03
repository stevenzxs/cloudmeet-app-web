import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'

const source = readFileSync(new URL('../src/components/MeetingStage.vue', import.meta.url), 'utf8')

test('mobile browser meetings lock the layout to the responsive tile view', () => {
  assert.match(source, /function isMobileGalleryLocked\(\): boolean\s*\{[^}]*props\.mobileBrowserJoin[^}]*props\.mode === 'web'/s)
  assert.match(source, /const activeMeetingLayout = ref<MeetingLayoutMode>\([\s\S]*?props\.mobileBrowserJoin && props\.mode === 'web'\s*\? 'auto'/)
  assert.match(source, /function applyMeetingLayout\(mode: MeetingLayoutMode, options: \{ silent\?: boolean \} = \{\}\): void \{\s*if \(isMobileGalleryLocked\(\)\) mode = 'auto'/)
})

test('mobile tile view changes restore gallery without recursively scheduling retries', () => {
  assert.match(source, /on\('tileViewChanged',\s*\(payload: unknown\) => \{\s*if \(isMobileGalleryLocked\(\) && \(payload as \{ enabled\?: unknown \} \| null\)\?\.enabled === false\) \{\s*const api = jitsiApi\.value\s*if \(api\) applyTileViewLayout\(api, getMeetingLayoutTileCount\('auto'\)\)\s*\}\s*scheduleMeetingBannerOverlaySync\(\)\s*\}\)/)
})

test('desktop participant main-view selection remains available', () => {
  const handler = source.match(/function openParticipantMainView\(participantId: string\): void \{[\s\S]*?\n\}/)?.[0]
  assert.ok(handler)
  assert.match(handler, /applyMeetingLayout\('default'\)/)
})
