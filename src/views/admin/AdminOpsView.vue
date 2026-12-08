<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref } from 'vue'
import {
  adminOpsApi,
  formatBytes,
  formatRate,
  type ServiceEntry,
  type SystemMetrics,
} from '../../api/adminOpsApi'

const REFRESH_INTERVAL_MS = 30_000

const metrics = ref<SystemMetrics | null>(null)
const services = ref<ServiceEntry[]>([])
const loading = ref(false)
const error = ref('')
const lastRefreshAt = ref<Date | null>(null)

let timer: ReturnType<typeof setInterval> | null = null
let disposed = false
let inFlight = false

async function load(): Promise<void> {
  if (inFlight || disposed) return
  inFlight = true
  loading.value = true
  error.value = ''
  try {
    const [m, s] = await Promise.all([adminOpsApi.metrics(), adminOpsApi.services()])
    if (disposed) return
    metrics.value = m
    services.value = s.services
    lastRefreshAt.value = new Date()
  } catch (cause) {
    if (disposed) return
    error.value = cause instanceof Error ? cause.message : '运维数据加载失败，请重试'
  } finally {
    inFlight = false
    if (!disposed) loading.value = false
  }
}

function handleVisibility(): void {
  if (document.hidden) stopTimer()
  else {
    void load()
    startTimer()
  }
}

function startTimer(): void {
  stopTimer()
  timer = setInterval(() => { void load() }, REFRESH_INTERVAL_MS)
}

function stopTimer(): void {
  if (timer !== null) {
    clearInterval(timer)
    timer = null
  }
}

onMounted(() => {
  void load()
  startTimer()
  document.addEventListener('visibilitychange', handleVisibility)
})

onBeforeUnmount(() => {
  disposed = true
  stopTimer()
  document.removeEventListener('visibilitychange', handleVisibility)
})

function statusLabel(status: ServiceEntry['status']): string {
  return ({ UP: '在线', DOWN: '异常', UNKNOWN: '未知' })[status]
}

function statusColor(status: ServiceEntry['status']): 'success' | 'error' | 'neutral' {
  return ({ UP: 'success', DOWN: 'error', UNKNOWN: 'neutral' } as const)[status]
}

function formatTime(value: string | null): string {
  return value ? new Date(value).toLocaleString() : '未探测'
}
</script>

<template>
  <div class="ops nuxt-ui-page">
    <div class="ops-head">
      <div>
        <h2 class="ops-title">服务器资源</h2>
        <p class="ops-sub">
          每 30 秒自动刷新<span v-if="lastRefreshAt"> · 上次刷新 {{ lastRefreshAt.toLocaleTimeString() }}</span>
        </p>
      </div>
      <div class="ops-head-right">
        <UBadge color="success" variant="subtle">
          <span class="live-dot" />Live · 30s
        </UBadge>
        <UButton color="neutral" variant="outline" icon="i-lucide-refresh-cw" :loading="loading" @click="load">
          刷新
        </UButton>
      </div>
    </div>

    <UAlert v-if="error" color="error" variant="subtle" icon="i-lucide-alert-triangle" :title="error" />

    <div v-if="metrics" class="ops-cards">
      <section class="metric-card">
        <div class="metric-head">
          <span class="metric-tile tone-accent"><UIcon name="i-lucide-cpu" /></span>
          <span class="metric-label">CPU 使用率</span>
        </div>
        <p class="metric-value">{{ metrics.cpuPercent.toFixed(1) }}%</p>
        <div class="metric-bar"><div class="metric-bar-fill tone-accent-bg" :style="{ width: `${Math.min(100, metrics.cpuPercent)}%` }" /></div>
      </section>
      <section class="metric-card">
        <div class="metric-head">
          <span class="metric-tile tone-ok"><UIcon name="i-lucide-memory-stick" /></span>
          <span class="metric-label">内存</span>
        </div>
        <p class="metric-value">{{ formatBytes(metrics.memory.usedBytes) }} / {{ formatBytes(metrics.memory.totalBytes) }}</p>
        <div class="metric-bar"><div class="metric-bar-fill tone-ok-bg" :style="{ width: `${Math.min(100, metrics.memory.percent)}%` }" /></div>
        <p class="metric-sub">使用率 {{ metrics.memory.percent.toFixed(1) }}%</p>
      </section>
      <section class="metric-card">
        <div class="metric-head">
          <span class="metric-tile tone-warn"><UIcon name="i-lucide-hard-drive" /></span>
          <span class="metric-label">硬盘</span>
        </div>
        <template v-if="metrics.disks.length">
          <p class="metric-value">{{ formatBytes(metrics.disks[0].usedBytes) }} / {{ formatBytes(metrics.disks[0].totalBytes) }}</p>
          <div class="metric-bar"><div class="metric-bar-fill tone-warn-bg" :style="{ width: `${Math.min(100, metrics.disks[0].percent)}%` }" /></div>
          <p class="metric-sub">{{ metrics.disks[0].mount }} · 使用率 {{ metrics.disks[0].percent.toFixed(1) }}%<template v-if="metrics.disks.length > 1"> · 共 {{ metrics.disks.length }} 个挂载点</template></p>
        </template>
        <p v-else class="metric-value">-</p>
      </section>
      <section class="metric-card">
        <div class="metric-head">
          <span class="metric-tile tone-neutral"><UIcon name="i-lucide-arrow-down-up" /></span>
          <span class="metric-label">网络流量</span>
        </div>
        <p class="metric-value">↓ {{ formatRate(metrics.network.rxPerSec) }}</p>
        <p class="metric-sub">↑ {{ formatRate(metrics.network.txPerSec) }} · 累计收 {{ formatBytes(metrics.network.rxBytes) }} / 发 {{ formatBytes(metrics.network.txBytes) }}</p>
      </section>
    </div>

    <div class="ops-services-head">
      <h2 class="ops-services-title">会议服务状态</h2>
      <p class="ops-sub">由后端定时探测，重启次数持久化记录</p>
    </div>

    <section class="services-panel">
      <table class="services-table">
        <thead>
          <tr><th>服务</th><th>状态</th><th>最近检查时间</th><th>重启次数</th></tr>
        </thead>
        <tbody>
          <tr v-if="!services.length"><td colspan="4" class="services-empty">暂无服务数据</td></tr>
          <tr v-for="service in services" :key="service.name">
            <td class="service-name"><UIcon name="i-lucide-server" />{{ service.name }}</td>
            <td><UBadge :color="statusColor(service.status)" variant="subtle">{{ statusLabel(service.status) }}</UBadge></td>
            <td>{{ formatTime(service.lastCheckAt) }}</td>
            <td :class="{ 'restart-warn': service.restartCount > 0 }">{{ service.restartCount }} 次</td>
          </tr>
        </tbody>
      </table>
    </section>
  </div>
</template>

<style scoped>
.ops {
  display: flex;
  flex-direction: column;
  gap: 20px;
}

.ops-head,
.ops-head-right {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
}

.ops-title,
.ops-services-title {
  margin: 0;
  font-size: 20px;
  font-weight: 700;
  color: var(--text-hi);
}

.ops-services-title {
  font-size: 16px;
}

.ops-sub {
  margin: 4px 0 0;
  font-size: 12px;
  color: var(--text-mid);
}

.live-dot {
  display: inline-block;
  width: 8px;
  height: 8px;
  border-radius: 4px;
  background: currentColor;
  margin-right: 4px;
}

.ops-cards {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(240px, 1fr));
  gap: 16px;
}

.metric-card {
  background: var(--panel-solid);
  border: 1px solid var(--line);
  border-radius: var(--radius-md);
  padding: 20px;
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.metric-head {
  display: flex;
  align-items: center;
  gap: 10px;
}

.metric-tile {
  width: 36px;
  height: 36px;
  border-radius: 8px;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  font-size: 18px;
}

.tone-accent { color: var(--accent); background: var(--accent-soft); }
.tone-ok { color: var(--ok); background: rgba(52, 211, 153, 0.14); }
.tone-warn { color: var(--warn); background: rgba(251, 191, 36, 0.14); }
.tone-neutral { color: var(--text-mid); background: var(--bg-2); }
.tone-accent-bg { background: var(--accent); }
.tone-ok-bg { background: var(--ok); }
.tone-warn-bg { background: var(--warn); }

.metric-label {
  font-size: 13px;
  font-weight: 500;
  color: var(--text-mid);
}

.metric-value {
  margin: 0;
  font-size: 24px;
  font-weight: 700;
  color: var(--text-hi);
}

.metric-sub {
  margin: 0;
  font-size: 12px;
  color: var(--text-low);
}

.metric-bar {
  height: 6px;
  border-radius: 3px;
  background: var(--bg-2);
  overflow: hidden;
}

.metric-bar-fill {
  height: 6px;
  border-radius: 3px;
  transition: width 0.4s var(--ease-out);
}

.ops-services-head {
  margin-top: 8px;
}

.services-panel {
  background: var(--panel-solid);
  border: 1px solid var(--line);
  border-radius: var(--radius-md);
  overflow-x: auto;
}

.services-table {
  width: 100%;
  min-width: 720px;
  text-align: left;
  font-size: 13px;
  border-collapse: collapse;
}

.services-table th,
.services-table td {
  padding: 12px 16px;
  border-bottom: 1px solid var(--line);
  white-space: nowrap;
}

.services-table th {
  color: var(--text-mid);
  font-size: 12px;
  font-weight: 600;
}

.service-name {
  font-family: var(--font-mono);
  font-weight: 500;
  display: flex;
  align-items: center;
  gap: 8px;
}

.services-empty {
  text-align: center;
  padding: 32px 0;
  color: var(--text-low);
}

.restart-warn {
  color: var(--danger);
  font-weight: 600;
}
</style>
