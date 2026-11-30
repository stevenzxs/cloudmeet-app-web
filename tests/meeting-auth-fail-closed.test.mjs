import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'

const meetingApi = readFileSync(new URL('../src/api/meetingApi.ts', import.meta.url), 'utf8')
const hostTokenApi = readFileSync(new URL('../src/api/hostTokenApi.ts', import.meta.url), 'utf8')
const requestApi = readFileSync(new URL('../src/api/request.ts', import.meta.url), 'utf8')

test('meeting listing does not turn auth/network failures into cached authorization', () => {
  const body = meetingApi.slice(meetingApi.indexOf('export async function fetchScheduledMeetings'), meetingApi.indexOf('export async function fetchMeetingHistory'))
  assert.doesNotMatch(body, /return cached\.filter|return cached\s*$/)
  assert.match(body, /throw error/)
})

test('creating/scheduling meetings cannot continue locally after API failure', () => {
  const create = meetingApi.slice(meetingApi.indexOf('export async function createInstantMeeting'), meetingApi.indexOf('export async function checkJoinMeeting'))
  assert.doesNotMatch(create, /catch\s*\(/)
  const schedule = meetingApi.slice(meetingApi.indexOf('export async function saveScheduledMeeting'), meetingApi.indexOf('export async function createInstantMeeting'))
  assert.doesNotMatch(schedule, /catch\s*\(/)
})

test('host token API does not convert authorization or network errors into join permission', () => {
  assert.match(hostTokenApi, /throw|reject/)
  assert.doesNotMatch(hostTokenApi, /catch\s*\(/)
})

test('request client includes cookies for API calls and does not synthesize bearer tokens from browser storage', () => {
  assert.match(requestApi, /withCredentials\s*:\s*true/)
  assert.doesNotMatch(requestApi, /function getToken/)
  assert.doesNotMatch(requestApi, /headers\.set\('Authorization', `Bearer/)
})
