<script setup lang="ts">
import { computed } from 'vue'
import { getUser } from '../stores/user'
import { sanitizeMeetingId } from '../utils/jitsi'
import MeetingStage from '../components/MeetingStage.vue'

const props = defineProps<{
  roomName: string
  subject?: string
}>()

const roomName = computed(() => sanitizeMeetingId(props.roomName, 9))
const displayName = getUser()?.name.trim() ?? ''
const invalidRoom = computed(() => roomName.value.length !== 9)
const missingDisplayName = !displayName
</script>

<template>
  <main class="mobile-meeting-page">
    <section v-if="invalidRoom || missingDisplayName" class="mobile-meeting-error" role="alert">
      <h1>{{ invalidRoom ? '会议邀请无效' : '无法读取登录昵称' }}</h1>
      <p>{{ invalidRoom ? '会议号无效，请检查邀请链接。' : '请重新登录后再加入会议。' }}</p>
    </section>
    <MeetingStage
      v-else
      :room-name="roomName"
      :subject="props.subject"
      :display-name="displayName"
      mobile-browser-join
      mobile-browser-toolbar
    />
  </main>
</template>

<style scoped>
.mobile-meeting-page {
  position: fixed;
  inset: 0;
  display: flex;
  flex-direction: column;
  height: 100dvh;
  min-height: 0;
  background: #080d14;
}

.mobile-meeting-error {
  display: grid;
  min-height: 100%;
  place-content: center;
  gap: 8px;
  padding: 24px;
  color: #f1f5f9;
  text-align: center;
}

.mobile-meeting-error h1,
.mobile-meeting-error p {
  margin: 0;
}

.mobile-meeting-error p {
  color: #a8b3c2;
}
</style>
