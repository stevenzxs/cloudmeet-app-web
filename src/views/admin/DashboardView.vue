<script setup lang="ts">
import { onMounted, ref } from 'vue'
import { adminStatsApi, formatDuration, type StatsOverview } from '../../api/adminStatsApi'

const stats = ref<StatsOverview | null>(null)
const loading = ref(false)
const error = ref('')

const cards = [
  { key: 'running', label: '进行中会议', icon: 'i-lucide-video', tone: 'ok' },
  { key: 'scheduled', label: '预定会议', icon: 'i-lucide-calendar-clock', tone: 'accent' },
  { key: 'ended', label: '历史会议', icon: 'i-lucide-history', tone: 'neutral' },
] as const

async function load() {
  loading.value = true
  error.value = ''
  try {
    stats.value = await adminStatsApi.overview()
  } catch (cause) {
    error.value = cause instanceof Error ? cause.message : '加载失败'
  } finally {
    loading.value = false
  }
}

onMounted(load)
</script>

<template>
  <div class="dashboard nuxt-ui-page">
    <div class="dashboard-head">
      <div>
        <h2 class="dashboard-title">会议数据概览</h2>
        <p class="dashboard-sub">实时统计会议与账号数据，数据来自管理接口</p>
      </div>
      <UButton color="neutral" variant="outline" icon="i-lucide-refresh-cw" :loading="loading" @click="load">
        刷新
      </UButton>
    </div>

    <UAlert v-if="error" color="error" variant="subtle" icon="i-lucide-alert-triangle" :title="error" />

    <div v-if="stats" class="dashboard-cards">
      <section v-for="card in cards" :key="card.key" class="stat-card">
        <div class="stat-head">
          <span class="stat-tile" :class="`tone-${card.tone}`"><UIcon :name="card.icon" /></span>
          <span class="stat-label">{{ card.label }}</span>
        </div>
        <p class="stat-value">{{ stats[card.key].count }} 场</p>
        <p class="stat-sub">累计时长 {{ formatDuration(stats[card.key].totalSeconds) }}</p>
      </section>
      <section class="stat-card">
        <div class="stat-head">
          <span class="stat-tile tone-warn"><UIcon name="i-lucide-users" /></span>
          <span class="stat-label">注册用户</span>
        </div>
        <p class="stat-value">{{ stats.users.total }} 人</p>
        <p class="stat-sub">
          正常 {{ stats.users.approved }} · 待审批 {{ stats.users.pending }} · 禁用 {{ stats.users.disabled }}
        </p>
      </section>
    </div>
  </div>
</template>

<style scoped>
.dashboard {
  display: flex;
  flex-direction: column;
  gap: 20px;
}

.dashboard-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 16px;
}

.dashboard-title {
  margin: 0;
  font-size: 20px;
  font-weight: 700;
  color: var(--text-hi);
}

.dashboard-sub {
  margin: 4px 0 0;
  font-size: 12px;
  color: var(--text-mid);
}

.dashboard-cards {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(240px, 1fr));
  gap: 16px;
}

.stat-card {
  background: var(--panel-solid);
  border: 1px solid var(--line);
  border-radius: var(--radius-md);
  padding: 20px;
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.stat-head {
  display: flex;
  align-items: center;
  gap: 10px;
}

.stat-tile {
  width: 36px;
  height: 36px;
  border-radius: 8px;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  font-size: 18px;
}

.tone-ok { color: var(--ok); background: rgba(52, 211, 153, 0.14); }
.tone-accent { color: var(--accent); background: var(--accent-soft); }
.tone-neutral { color: var(--text-mid); background: var(--bg-2); }
.tone-warn { color: var(--warn); background: rgba(251, 191, 36, 0.14); }

.stat-label {
  font-size: 13px;
  font-weight: 500;
  color: var(--text-mid);
}

.stat-value {
  margin: 0;
  font-size: 28px;
  font-weight: 700;
  color: var(--text-hi);
}

.stat-sub {
  margin: 0;
  font-size: 12px;
  color: var(--text-low);
}
</style>
