<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref } from 'vue'
import { applyTheme, getCurrentTheme, onThemeChange, type ThemeMode } from '../../utils/theme'
import { adminAiSettingsApi, type AdminAiSettings } from '../../api/adminAiSettingsApi'

const current = ref<ThemeMode>(getCurrentTheme())
const stopSync = onThemeChange(theme => { current.value = theme })
const settings = ref<AdminAiSettings | null>(null)
const loading = ref(false)
const saving = ref<'asr' | 'minutes' | null>(null)
const error = ref('')
const notice = ref('')
const asrKey = ref('')
const asrWorkspace = ref('')
const asrModel = ref('')
const minutesKey = ref('')
const minutesEndpoint = ref('')
const minutesModel = ref('')

const options: Array<{ key: ThemeMode; label: string; icon: string }> = [
  { key: 'dark', label: '深色', icon: 'i-lucide-moon' },
  { key: 'light', label: '浅色', icon: 'i-lucide-sun' },
]

function choose(theme: ThemeMode): void {
  applyTheme(theme)
  current.value = theme
}

onBeforeUnmount(stopSync)

async function loadSettings(): Promise<void> {
  loading.value = true
  error.value = ''
  try {
    settings.value = await adminAiSettingsApi.get()
    asrWorkspace.value = settings.value.asr.workspaceId ?? ''
    asrModel.value = settings.value.asr.model
    minutesEndpoint.value = settings.value.minutes.endpoint ?? ''
    minutesModel.value = settings.value.minutes.model
  } catch (cause) { error.value = cause instanceof Error ? cause.message : '读取 AI 配置失败' }
  finally { loading.value = false }
}

async function saveAsr(): Promise<void> {
  if (!asrWorkspace.value.trim() || !asrModel.value.trim()) { error.value = 'Workspace ID 和模型不能为空'; return }
  saving.value = 'asr'; error.value = ''; notice.value = ''
  try {
    await adminAiSettingsApi.saveAsr({ apiKey: asrKey.value || undefined, workspaceId: asrWorkspace.value.trim(), model: asrModel.value.trim() })
    asrKey.value = ''; notice.value = '已保存。新建转录会话使用最新配置；进行中的会话不受影响，无需重启 Jigasi。'
    await loadSettings()
  } catch (cause) { error.value = cause instanceof Error ? cause.message : '保存 ASR 配置失败' }
  finally { saving.value = null }
}

async function saveMinutes(): Promise<void> {
  if (!minutesEndpoint.value.trim() || !minutesModel.value.trim()) { error.value = 'Endpoint 和模型不能为空'; return }
  saving.value = 'minutes'; error.value = ''; notice.value = ''
  try {
    await adminAiSettingsApi.saveMinutes({ apiKey: minutesKey.value || undefined, endpoint: minutesEndpoint.value.trim(), model: minutesModel.value.trim() })
    minutesKey.value = ''; notice.value = '会议总结配置已保存。'
    await loadSettings()
  } catch (cause) { error.value = cause instanceof Error ? cause.message : '保存总结配置失败' }
  finally { saving.value = null }
}

async function clearProvider(provider: 'asr' | 'minutes'): Promise<void> {
  saving.value = provider; error.value = ''; notice.value = ''
  try {
    if (provider === 'asr') await adminAiSettingsApi.clearAsr()
    else await adminAiSettingsApi.clearMinutes()
    notice.value = '管理后台覆盖已清除，后续请求恢复使用 Compose 配置。'
    await loadSettings()
  } catch (cause) { error.value = cause instanceof Error ? cause.message : '清除配置失败' }
  finally { saving.value = null }
}

onMounted(loadSettings)
</script>

<template>
  <div class="settings nuxt-ui-page">
    <section class="settings-card">
      <div class="settings-head">
        <h2 class="settings-title">外观主题</h2>
        <p class="settings-sub">切换管理后台显示主题，立即生效并本地保存</p>
      </div>
      <div class="theme-options">
        <button
          v-for="option in options"
          :key="option.key"
          type="button"
          class="theme-option"
          :class="{ 'is-active': current === option.key }"
          :aria-pressed="current === option.key"
          @click="choose(option.key)"
        >
          <span class="theme-preview" :class="`preview-${option.key}`">
            <span class="preview-sidebar">
              <span v-for="i in 4" :key="i" class="preview-nav" :class="{ 'preview-nav-active': i === 1 }" />
            </span>
            <span class="preview-content">
              <span class="preview-line" />
              <span class="preview-cards"><span class="preview-card" /><span class="preview-card" /></span>
            </span>
          </span>
          <span class="theme-option-label">
            <span class="theme-radio" :class="{ 'is-checked': current === option.key }" />
            <UIcon :name="option.icon" />
            {{ option.label }}
            <UBadge v-if="current === option.key" color="primary" variant="subtle">当前</UBadge>
          </span>
        </button>
      </div>
    </section>
    <div v-if="error" role="alert" class="settings-message is-error">{{ error }}</div>
    <div v-if="notice" role="status" class="settings-message">{{ notice }}</div>
    <section class="settings-card provider-card">
      <div class="settings-head"><h2 class="settings-title">阿里百炼实时语音识别</h2><p class="settings-sub">{{ loading ? '正在读取配置…' : `配置来源：${settings?.asr.source === 'admin' ? '管理后台覆盖' : 'Compose 默认'} · ${settings?.asr.enabled ? '已启用' : '已禁用'}` }}</p></div>
      <label class="field-label">API Key <span v-if="settings?.asr.secretConfigured" class="configured">已配置（仅写入，不回显）</span><input v-model="asrKey" type="password" autocomplete="new-password" placeholder="留空则保持现有密钥" /></label>
      <label class="field-label">北京 Workspace ID<input v-model="asrWorkspace" autocomplete="off" /></label>
      <label class="field-label">模型<input v-model="asrModel" autocomplete="off" /></label>
      <div class="provider-actions"><button class="action-button is-primary" :disabled="saving !== null" @click="saveAsr">{{ saving === 'asr' ? '保存中…' : '保存实时识别配置' }}</button><button class="action-button" :disabled="saving !== null" @click="clearProvider('asr')">清除管理后台覆盖</button></div>
      <p class="settings-sub">新建转录会话使用最新配置；进行中的会话不受影响，无需重启 Jigasi。</p>
    </section>
    <section class="settings-card provider-card">
      <div class="settings-head"><h2 class="settings-title">千问会议总结</h2><p class="settings-sub">{{ loading ? '正在读取配置…' : `配置来源：${settings?.minutes.source === 'admin' ? '管理后台覆盖' : 'Compose 默认'} · ${settings?.minutes.enabled ? '已启用' : '已禁用'}` }}</p></div>
      <label class="field-label">API Key <span v-if="settings?.minutes.secretConfigured" class="configured">已配置（仅写入，不回显）</span><input v-model="minutesKey" type="password" autocomplete="new-password" placeholder="留空则保持现有密钥" /></label>
      <label class="field-label">Endpoint<input v-model="minutesEndpoint" type="url" autocomplete="off" /></label>
      <label class="field-label">模型<input v-model="minutesModel" autocomplete="off" /></label>
      <div class="provider-actions"><button class="action-button is-primary" :disabled="saving !== null" @click="saveMinutes">{{ saving === 'minutes' ? '保存中…' : '保存总结配置' }}</button><button class="action-button" :disabled="saving !== null" @click="clearProvider('minutes')">清除管理后台覆盖</button></div>
      <p class="settings-sub">配置保存后，后续会议总结请求使用最新设置。</p>
    </section>
  </div>
</template>

<style scoped>
.settings {
  display: flex;
  flex-direction: column;
  gap: 20px;
}

.settings-card {
  max-width: 680px;
  background: var(--panel-solid);
  border: 1px solid var(--line);
  border-radius: var(--radius-md);
  padding: 24px;
  display: flex;
  flex-direction: column;
  gap: 16px;
}

.provider-card { width: min(100%, 720px); }
.field-label { display: flex; flex-direction: column; gap: 7px; color: var(--text-mid); font-size: 12px; }
.field-label input { min-height: 38px; padding: 8px 10px; color: var(--text-hi); background: var(--bg-1); border: 1px solid var(--line); border-radius: 8px; font: inherit; }
.field-label input:focus-visible { outline: 2px solid var(--accent); outline-offset: 1px; }
.configured { color: var(--text-mid); font-size: 11px; }
.provider-actions { display: flex; flex-wrap: wrap; gap: 10px; }
.action-button { min-height: 38px; padding: 8px 14px; color: var(--text-hi); background: var(--bg-1); border: 1px solid var(--line); border-radius: 8px; font: inherit; cursor: pointer; }
.action-button.is-primary { color: white; background: var(--accent); border-color: var(--accent); }
.action-button:disabled { opacity: .6; cursor: not-allowed; }
.settings-message { width: min(100%, 720px); padding: 12px 14px; border-radius: 8px; color: var(--text-hi); background: var(--bg-1); border: 1px solid var(--line); }
.settings-message.is-error { color: #b42318; border-color: #f2b8b5; }

.settings-title {
  margin: 0;
  font-size: 16px;
  font-weight: 600;
  color: var(--text-hi);
}

.settings-sub {
  margin: 4px 0 0;
  font-size: 12px;
  color: var(--text-mid);
}

.theme-options {
  display: flex;
  gap: 16px;
  flex-wrap: wrap;
}

.theme-option {
  width: 300px;
  padding: 12px;
  border-radius: 12px;
  border: 1px solid var(--line);
  background: var(--bg-1);
  cursor: pointer;
  display: flex;
  flex-direction: column;
  gap: 10px;
  font: inherit;
  color: var(--text-hi);
  transition: border-color 0.15s var(--ease-out);
}

.theme-option.is-active {
  border: 2px solid var(--accent);
  padding: 11px;
}

.theme-preview {
  display: flex;
  height: 130px;
  border-radius: 8px;
  overflow: hidden;
  border: 1px solid var(--line);
}

.preview-dark { background: #0f172a; }
.preview-light { background: #f8fafc; }

.preview-sidebar {
  width: 56px;
  display: flex;
  flex-direction: column;
  gap: 6px;
  padding: 8px;
}

.preview-dark .preview-sidebar { background: #1e293b; }
.preview-light .preview-sidebar { background: #ffffff; }

.preview-nav {
  height: 8px;
  border-radius: 4px;
}

.preview-dark .preview-nav { background: #334155; }
.preview-light .preview-nav { background: #e5e7eb; }
.preview-nav-active { background: var(--accent) !important; }

.preview-content {
  flex: 1;
  display: flex;
  flex-direction: column;
  gap: 8px;
  padding: 10px;
}

.preview-line {
  width: 80px;
  height: 10px;
  border-radius: 4px;
}

.preview-dark .preview-line { background: #334155; }
.preview-light .preview-line { background: #e5e7eb; }

.preview-cards {
  display: flex;
  gap: 8px;
}

.preview-card {
  flex: 1;
  height: 44px;
  border-radius: 6px;
}

.preview-dark .preview-card { background: #1e293b; }
.preview-light .preview-card { background: #ffffff; border: 1px solid #e5e7eb; }

.theme-option-label {
  display: flex;
  align-items: center;
  gap: 8px;
  font-size: 13px;
  font-weight: 600;
}

.theme-radio {
  width: 16px;
  height: 16px;
  border-radius: 8px;
  border: 1px solid var(--line-strong);
  background: var(--bg-1);
}

.theme-radio.is-checked {
  border: 5px solid var(--accent);
}
</style>
