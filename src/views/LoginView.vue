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
    await auth.login(username.value.trim(), password.value)
    const redirect = typeof route.query.redirect === 'string' ? route.query.redirect : '/desktop'
    await router.replace(redirect)
  } catch (cause) {
    error.value = cause instanceof Error ? cause.message : '登录失败，请检查账号和密码'
  } finally {
    busy.value = false
  }
}
</script>

<template>
  <main class="auth-shell">
    <section class="auth-card" aria-labelledby="login-title">
      <p class="eyebrow">CLOUDMEET · ACCOUNT</p>
      <h1 id="login-title">欢迎回来</h1>
      <p class="intro">登录后继续你的会议。</p>
      <form @submit.prevent="submit">
        <label for="username">账号</label>
        <input id="username" v-model="username" name="username" autocomplete="username" required maxlength="64">
        <label for="password">密码</label>
        <div class="password-field">
          <input id="password" v-model="password" name="password" :type="showPassword ? 'text' : 'password'" autocomplete="current-password" required>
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
        <p v-if="error" class="error" role="alert">{{ error }}</p>
        <button type="submit" :disabled="busy">{{ busy ? '正在登录…' : '登录' }}</button>
      </form>
      <p class="switch">还没有账号？ <RouterLink to="/register">注册</RouterLink></p>
    </section>
  </main>
</template>

<style scoped>
.auth-shell{min-height:100vh;display:grid;place-items:center;padding:24px;background:radial-gradient(ellipse at 75% 15%,var(--accent-soft) 0,transparent 40%),var(--bg-0);color:var(--text-hi);font-family:var(--font-body)}
.auth-card{width:min(100%,440px);padding:48px;background:var(--panel-solid);border:1px solid var(--line);border-radius:var(--radius-md);box-shadow:var(--shadow-card)}
.eyebrow{font:600 11px/1.4 var(--font-mono);letter-spacing:.16em;color:var(--accent)}
.auth-card h1{margin:18px 0 6px;font:600 34px/1.2 var(--font-display);letter-spacing:-.04em}
.intro,.switch{color:var(--text-mid);font-size:14px}
.auth-card form{display:grid;gap:10px;margin-top:30px}
.auth-card label{margin-top:8px;font-size:13px;font-weight:600}
.auth-card input{height:48px;padding:0 14px;border:1px solid var(--line-strong);border-radius:var(--radius-sm);background:var(--bg-1);color:var(--text-hi);font:inherit}
.auth-card input:focus{outline:2px solid var(--accent);outline-offset:1px}
.password-field{position:relative}.password-field input{width:100%;padding-right:48px}
.auth-card .password-visibility{position:absolute;top:50%;right:8px;display:grid;width:36px;height:36px;margin:0;padding:8px;place-items:center;transform:translateY(-50%);border:0;border-radius:var(--radius-sm);background:transparent;color:var(--text-mid);cursor:pointer}
.password-visibility:hover{background:var(--accent-soft);color:var(--accent-strong)}
.password-visibility:focus-visible{outline:2px solid var(--accent);outline-offset:1px}
.password-visibility svg{width:20px;height:20px;fill:none;stroke:currentColor;stroke-linecap:round;stroke-linejoin:round;stroke-width:1.8}
.auth-card button[type=submit]{height:48px;margin-top:12px;border:0;border-radius:var(--radius-sm);background:var(--accent-strong);color:#fff;font:600 15px inherit;cursor:pointer}
.auth-card button:disabled{opacity:.6;cursor:wait}.error{color:var(--danger);font-size:13px}.switch{margin-top:24px}.switch a{color:var(--accent-strong);font-weight:600}
</style>
