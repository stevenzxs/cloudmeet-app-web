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

test('mobile browser gallery uses portrait and landscape columns with a scrollable remote grid and local overlay', () => {
  assert.match(source, /function ensureMobileBrowserGalleryStyle\(\): void \{\s*if \(!props\.mobileBrowserJoin \|\| props\.mode !== 'web'\) return/)
  const galleryStyleStart = source.indexOf('function ensureMobileBrowserGalleryStyle(): void {')
  const galleryStyleEnd = source.indexOf('function getMobileGalleryColumnCount(', galleryStyleStart)
  const galleryStyle = source.slice(galleryStyleStart, galleryStyleEnd)
  const css = galleryStyle?.match(/style\.textContent = `([\s\S]*?)`/)?.[1]
  assert.ok(css, 'mobile gallery CSS should exist')
  assert.match(css, /overflow-y:\s*auto/)
  assert.match(css, /position:\s*absolute/)
  assert.match(css, /top:\s*\d+px/)
  assert.match(css, /right:\s*\d+px/)
  assert.match(source, /function getMobileGalleryColumnCount\(width: number, height: number\): number \{\s*return height > width \? 1 : 2/)
  assert.match(source, /function applyMobileBrowserGalleryDimensions\(\): void \{[\s\S]*?getMobileGalleryColumnCount\([\s\S]*?getStrictGridMetrics\(/)
})

test('desktop participant main-view selection remains available', () => {
  const handler = source.match(/function openParticipantMainView\(participantId: string\): void \{[\s\S]*?\n\}/)?.[0]
  assert.ok(handler)
  assert.match(handler, /applyMeetingLayout\('default'\)/)
})

test('mobile remote double-click enters single-participant browser fullscreen and exits back to gallery', () => {
  assert.match(source, /function handleMobileGalleryVideoDoubleClick\(event: MouseEvent\): void \{[\s\S]*?requestFullscreen\(\)/)
  assert.match(source, /function getMobileGalleryParticipantId\(target: EventTarget \| null\): string \{[\s\S]*?localParticipantId\.value[\s\S]*?return ''/)
  assert.match(source, /focusedMobileParticipantId = ref\(''\)/)
  assert.match(source, /document\.addEventListener\('fullscreenchange', handleMobileGalleryFullscreenChange\)/)
  assert.match(source, /function handleMobileGalleryFullscreenChange\(\): void \{[\s\S]*?document\.fullscreenElement[\s\S]*?focusedMobileParticipantId\.value = ''/)
  assert.match(source, /catch[\s\S]*?focusedMobileParticipantId\.value = ''/)
  assert.match(source, /participantLeft[\s\S]*?focusedMobileParticipantId\.value === participantId[\s\S]*?exitFullscreen\(\)/)
})
