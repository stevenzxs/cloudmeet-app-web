<script setup lang="ts">
import { ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useAuthStore } from '../stores/auth'

const router = useRouter()
const route = useRoute()
const auth = useAuthStore()
const username = ref('')
const password = ref('')
const showPassword = ref(false)
const busy = ref(false)
const error = ref('')

async function submit(): Promise<void> {
  if (busy.value) return
  busy.value = true
  error.value = ''
  try {
    const user = await auth.login(username.value.trim(), password.value)
    const redirect = typeof route.query.redirect === 'string' ? route.query.redirect : (user.role === 'ADMIN' ? '/admin/dashboard' : '/desktop')
    await router.replace(redirect)
  } catch (cause) {
    error.value = cause instanceof Error ? cause.message : '登录失败，请检查账号和密码'
  } finally {
    busy.value = false
  }
}
</script>

<template>
  <main class="nuxt-ui-page auth-shell min-h-screen grid place-items-center px-5 py-10 sm:px-8">
    <section class="auth-card w-full max-w-md rounded-2xl border p-8 shadow-2xl sm:p-10" aria-labelledby="login-title">
      <div class="mb-8">
        <p class="eyebrow mb-3">CLOUDMEET <span class="opacity-50">/</span> ACCOUNT</p>
        <h1 id="login-title" class="text-3xl font-semibold tracking-tight">欢迎回来</h1>
        <p class="intro mt-2">登录后继续你的会议。</p>
      </div>
      <form class="grid gap-5" @submit.prevent="submit">
        <label class="grid gap-2 text-sm font-medium" for="username">账号
          <UInput id="username" v-model="username" name="username" autocomplete="username" required maxlength="64" size="xl" placeholder="请输入账号" />
        </label>
        <label class="grid gap-2 text-sm font-medium" for="password">密码
          <div class="password-field relative">
            <UInput id="password" v-model="password" name="password" :type="showPassword ? 'text' : 'password'" autocomplete="current-password" required size="xl" placeholder="请输入密码" />
            <button
              class="password-visibility"
              type="button"
              :aria-label="showPassword ? '隐藏密码' : '显示密码'"
              :aria-pressed="showPassword"
              @click="showPassword = !showPassword"
            >
            <svg v-if="showPassword" viewBox="0 0 24 24" aria-hidden="true">
              <path d="M3 3l18 18M10.6 10.6a2 2 0 002.8 2.8M9.9 5.2A10.8 10.8 0 0112 5c5 0 9 4 10 7-.4 1.2-1.3 2.4-2.5 3.4M6.2 6.2C3.8 7.5 2.4 9.2 2 12c1 3 5 7 10 7 1.1 0 2.1-.2 3-.5" />
            </svg>
            <svg v-else viewBox="0 0 24 24" aria-hidden="true">
              <path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12z" />
              <circle cx="12" cy="12" r="3" />
            </svg>
            </button>
          </div>
        </label>
        <UAlert v-if="error" color="error" variant="soft" :description="error" role="alert" />
        <UButton type="submit" block size="xl" :loading="busy" :disabled="busy">{{ busy ? '正在登录…' : '登录' }}</UButton>
      </form>
      <p class="switch mt-7 text-center text-sm">还没有账号？ <RouterLink to="/register">注册</RouterLink></p>
    </section>
  </main>
</template>

<style scoped>
.auth-shell{background:radial-gradient(ellipse at 75% 15%,var(--accent-soft) 0,transparent 40%),var(--bg-0);color:var(--text-hi);font-family:var(--font-body)}
.auth-card{background:var(--panel-solid);border-color:var(--line);box-shadow:var(--shadow-card)}
.eyebrow{font:600 11px/1.4 var(--font-mono);letter-spacing:.16em;color:var(--accent)}
.intro,.switch{color:var(--text-mid)}
.password-field :deep(input){padding-right:48px}
.password-field :deep(button:first-of-type){padding-right:42px}
.password-visibility{position:absolute;z-index:1;top:50%;right:8px;display:grid;width:36px;height:36px;margin:0;padding:8px;place-items:center;transform:translateY(-50%);border:0;border-radius:var(--radius-sm);background:transparent;color:var(--text-mid);cursor:pointer}
.password-visibility:hover{background:var(--accent-soft);color:var(--accent-strong)}
.password-visibility:focus-visible{outline:2px solid var(--accent);outline-offset:1px}
.password-visibility svg{width:20px;height:20px;fill:none;stroke:currentColor;stroke-linecap:round;stroke-linejoin:round;stroke-width:1.8}
.switch a{color:var(--accent-strong);font-weight:600}
</style>
