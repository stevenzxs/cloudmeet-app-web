import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import test from 'node:test'

const viewPath = fileURLToPath(new URL('../src/views/MobileMeetingView.vue', import.meta.url))
const stagePath = fileURLToPath(new URL('../src/components/MeetingStage.vue', import.meta.url))
const view = readFileSync(viewPath, 'utf8')
const stage = readFileSync(stagePath, 'utf8')
const toolbarPath = fileURLToPath(new URL('../src/components/CustomToolbar.vue', import.meta.url))
const toolbar = readFileSync(toolbarPath, 'utf8')
const stageTemplate = stage.slice(stage.indexOf('<template>'), stage.indexOf('</template>'))
const stageStyles = stage.slice(stage.indexOf('<style'))
const toolbarTemplate = toolbar.slice(toolbar.indexOf('<template>'), toolbar.indexOf('<style'))
const toolbarStyles = toolbar.slice(toolbar.indexOf('<style'))
const mobilePageStyles = view.match(/\.mobile-meeting-page\s*\{([^}]*)\}/)?.[1] ?? ''
const toolbarSlotStyles = stage.match(/\.meeting-stage__toolbar-slot\s*\{([^}]*)\}/)?.[1] ?? ''

test('mobile meeting page gives MeetingStage a viewport-sized parent', () => {
  assert.match(mobilePageStyles, /display:\s*flex\s*;/)
  assert.match(mobilePageStyles, /flex-direction:\s*column\s*;/)
  assert.match(mobilePageStyles, /height:\s*100dvh\s*;/)
  assert.match(mobilePageStyles, /min-height:\s*0\s*;/)
})

test('mobile browser toolbar overlays the full-height iframe at the bottom', () => {
  assert.match(stageTemplate, /'meeting-stage--mobile-browser':\s*props\.mobileBrowserJoin/)
  assert.match(stageStyles, /\.meeting-stage--mobile-browser\s+\.meeting-stage__toolbar-slot\s*\{[^}]*position:\s*absolute\s*;[^}]*bottom:\s*0\s*;[^}]*z-index:\s*40\s*;/s)
  assert.match(toolbarSlotStyles, /flex:\s*0\s+0\s+var\(--custom-toolbar-height\)\s*;/)
  assert.doesNotMatch(toolbarSlotStyles, /position:\s*absolute/)
})

test('mobile route explicitly opts into mobile browser toolbar without device detection', () => {
  assert.match(view, /mobile-browser-toolbar/)
  assert.match(stage, /mobileBrowserToolbar\?:\s*boolean/)
  assert.match(stageTemplate, /:mobile-browser-toolbar="props\.mobileBrowserToolbar"/)
  assert.match(stageTemplate, /:mobile-browser-toolbar="props\.mobileBrowserToolbar"[\s\S]*?<CustomToolbar|<CustomToolbar[\s\S]*?:mobile-browser-toolbar="props\.mobileBrowserToolbar"/)
  assert.doesNotMatch(toolbar, /navigator\.userAgent|matchMedia\(/)
})

test('mobile browser toolbar has four evenly spaced primary actions and secondary actions in More', () => {
  assert.match(toolbarTemplate, /v-if="mobileBrowserToolbar"[\s\S]*?toolbar-mobile-primary/)
  assert.match(toolbarTemplate, /toolbar-mobile-primary[\s\S]*?toggleAudio[\s\S]*?toggleVideo[\s\S]*?toggleMobileMore[\s\S]*?toggleEndMenu/)
  assert.match(toolbarTemplate, /mobile-more-sheet[\s\S]*?openMobileMeetingAction\('share'\)[\s\S]*?openMobileMeetingAction\('participants'\)[\s\S]*?openMobileMeetingAction\('chat'\)/)
  assert.match(toolbarStyles, /toolbar-mobile-primary[\s\S]*?justify-content:\s*space-around\s*;/)
  assert.match(toolbarTemplate, /v-if="androidEmbed"[\s\S]*?mobile-more-trigger/)
})
