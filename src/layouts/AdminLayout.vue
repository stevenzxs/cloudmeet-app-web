<script setup lang="ts">
import { computed } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useAuthStore } from '../stores/auth'

const route = useRoute()
const router = useRouter()
const auth = useAuthStore()

const navItems = [
  { name: 'admin-dashboard', label: '概览', icon: 'i-lucide-layout-dashboard' },
  { name: 'admin-users', label: '用户管理', icon: 'i-lucide-users' },
  { name: 'admin-ops', label: '运维管理', icon: 'i-lucide-server-cog' },
  { name: 'admin-settings', label: '系统设置', icon: 'i-lucide-settings' },
] as const

const activeTitle = computed(() => navItems.find(item => item.name === route.name)?.label ?? '管理后台')
const account = computed(() => auth.profile.value?.account ?? 'admin')
const avatarLetter = computed(() => account.value.slice(0, 1).toUpperCase())

async function logout() {
  await auth.logout()
  await router.replace({ name: 'login' })
}
</script>

<template>
  <div class="admin-shell">
    <aside class="admin-sidebar">
      <div class="admin-brand">
        <span class="admin-brand-logo"><UIcon name="i-lucide-video" /></span>
        <span class="admin-brand-name">云会议</span>
      </div>
      <nav class="admin-nav">
        <RouterLink
          v-for="item in navItems"
          :key="item.name"
          :to="{ name: item.name }"
          class="admin-nav-item"
          :class="{ 'is-active': route.name === item.name }"
        >
          <UIcon :name="item.icon" class="admin-nav-icon" />
          <span class="admin-nav-label">{{ item.label }}</span>
        </RouterLink>
      </nav>
    </aside>
    <div class="admin-main">
      <header class="admin-topbar">
        <h1 class="admin-topbar-title">{{ activeTitle }}</h1>
        <div class="admin-topbar-right">
          <span class="admin-topbar-account">{{ account }}</span>
          <span class="admin-avatar">{{ avatarLetter }}</span>
          <UButton color="neutral" variant="ghost" icon="i-lucide-log-out" aria-label="退出登录" @click="logout" />
        </div>
      </header>
      <main class="admin-content">
        <RouterView />
      </main>
    </div>
  </div>
</template>

<style scoped>
.admin-shell {
  display: flex;
  min-height: 100vh;
  background: var(--bg-0);
  color: var(--text-hi);
  font-family: var(--font-body);
}

.admin-sidebar {
  width: 220px;
  flex-shrink: 0;
  background: var(--panel-solid);
  border-right: 1px solid var(--line);
  padding: 20px 12px;
  display: flex;
  flex-direction: column;
  gap: 4px;
}

.admin-brand {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 0 8px 16px;
}

.admin-brand-logo {
  width: 32px;
  height: 32px;
  border-radius: 8px;
  background: var(--accent);
  color: var(--bg-0);
  display: inline-flex;
  align-items: center;
  justify-content: center;
  font-size: 16px;
}

.admin-brand-name {
  font-size: 15px;
  font-weight: 700;
}

.admin-nav {
  display: flex;
  flex-direction: column;
  gap: 4px;
}

.admin-nav-item {
  display: flex;
  align-items: center;
  gap: 10px;
  height: 40px;
  padding: 0 10px;
  border-radius: 8px;
  color: var(--text-mid);
  font-size: 13px;
  font-weight: 500;
  text-decoration: none;
  transition: background 0.15s var(--ease-out), color 0.15s var(--ease-out);
}

.admin-nav-item:hover {
  color: var(--text-hi);
  background: var(--bg-2);
}

.admin-nav-item.is-active {
  color: var(--accent);
  background: var(--accent-soft);
  font-weight: 600;
}

.admin-nav-icon {
  font-size: 16px;
  flex-shrink: 0;
}

.admin-main {
  flex: 1;
  min-width: 0;
  display: flex;
  flex-direction: column;
}

.admin-topbar {
  height: 60px;
  flex-shrink: 0;
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 0 24px;
  background: var(--panel-solid);
  border-bottom: 1px solid var(--line);
}

.admin-topbar-title {
  font-size: 16px;
  font-weight: 600;
  margin: 0;
}

.admin-topbar-right {
  display: flex;
  align-items: center;
  gap: 12px;
}

.admin-topbar-account {
  font-size: 13px;
  font-weight: 500;
  color: var(--text-mid);
}

.admin-avatar {
  width: 32px;
  height: 32px;
  border-radius: 16px;
  background: var(--accent-soft);
  color: var(--accent);
  display: inline-flex;
  align-items: center;
  justify-content: center;
  font-size: 13px;
  font-weight: 600;
}

.admin-content {
  flex: 1;
  padding: 24px;
  min-width: 0;
}

@media (max-width: 768px) {
  .admin-sidebar {
    width: 56px;
    padding: 20px 8px;
  }

  .admin-brand-name,
  .admin-nav-label {
    display: none;
  }

  .admin-nav-item {
    justify-content: center;
  }
}
</style>
