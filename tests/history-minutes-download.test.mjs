import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'

const root = join(import.meta.dirname, '..')
const api = readFileSync(join(root, 'src/api/meetingApi.ts'), 'utf8')
const view = readFileSync(join(root, 'src/views/DesktopHomeView.vue'), 'utf8')

test('history meeting list exposes a download button for creators, admins, and key holders without opening join dialog', () => {
  assert.match(api, /export async function downloadMeetingMinutes\(roomName: string, hostKey: string\): Promise<Blob>/)
  assert.match(api, /\/minutes\/download`, undefined,\s*\{ headers: \{ 'X-Host-Key': hostKey \}, responseType: 'blob' \}/)
  assert.ok(api.includes("message.includes('403')"))
  assert.ok(api.includes('纪要尚未生成'))
  assert.match(view, /@click="downloadHistoryMinutes\(m\)"/)
  assert.match(view, /function canDownloadMinutes\(m: MeetingHistoryItem\): boolean/)
  assert.ok(view.includes("auth.profile.value?.role === 'ADMIN'"))
  assert.ok(view.includes("getCreatorIds(currentUser.value).includes(m.creatorId)"))
  assert.ok(view.includes('historyActionError.value'))
  assert.ok(!view.slice(view.indexOf('async function downloadHistoryMinutes'), view.indexOf('function cancelScheduled')).includes('showJoinPrompt('))
  assert.match(view, /URL\.createObjectURL\(blob\)/)
  assert.match(view, /window\.setTimeout\(\(\) => URL\.revokeObjectURL\(url\), 30_000\)/)
  assert.match(api, /export function getMeetingMinutesDownloadUrl\(roomName: string\)/)
  assert.match(api, /export async function checkMeetingMinutesDownload\(roomName: string, hostKey\?: string\)/)
  assert.match(view, /await checkMeetingMinutesDownload\(m\.roomName, m\.hostKey \|\| undefined\)/)
  assert.match(view, /link\.href = getMeetingMinutesDownloadUrl\(m\.roomName\)/)
})
