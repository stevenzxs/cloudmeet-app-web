<script setup lang="ts">
import { onBeforeUnmount, ref } from 'vue'
import { applyTheme, getCurrentTheme, onThemeChange, type ThemeMode } from '../../utils/theme'

const current = ref<ThemeMode>(getCurrentTheme())
const stopSync = onThemeChange(theme => { current.value = theme })

const options: Array<{ key: ThemeMode; label: string; icon: string }> = [
  { key: 'dark', label: '深色', icon: 'i-lucide-moon' },
  { key: 'light', label: '浅色', icon: 'i-lucide-sun' },
]

function choose(theme: ThemeMode): void {
  applyTheme(theme)
  current.value = theme
}

onBeforeUnmount(stopSync)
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
