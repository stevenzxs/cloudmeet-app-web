<script setup lang="ts">
import { ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useAuthStore } from '../stores/auth'

const router = useRouter()
const route = useRoute()
const auth = useAuthStore()
const username = ref('')
const password = ref('')
const busy = ref(false)
const error = ref('')

async function submit(): Promise<void> {
  if (busy.value) return
  busy.value = true
  error.value = ''
  try {
    await auth.login(username.value.trim(), password.value)
    const redirect = typeof route.query.redirect === 'string' ? route.query.redirect : '/'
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
        <input id="password" v-model="password" name="password" type="password" autocomplete="current-password" required>
        <p v-if="error" class="error" role="alert">{{ error }}</p>
        <button type="submit" :disabled="busy">{{ busy ? '正在登录…' : '登录' }}</button>
      </form>
      <p class="switch">还没有账号？ <RouterLink to="/register">注册</RouterLink></p>
    </section>
  </main>
</template>

<style scoped>
.auth-shell{min-height:100vh;display:grid;place-items:center;padding:24px;background:radial-gradient(ellipse at 75% 15%,#dceee8 0,transparent 40%),#f4f5f1;color:#172b28;font-family:'Noto Sans SC',sans-serif}.auth-card{width:min(100%,440px);padding:48px;background:#fff;border:1px solid #dce5df;border-radius:8px;box-shadow:0 24px 70px #1b45351a}.eyebrow{font:600 11px/1.4 'Sora',sans-serif;letter-spacing:.16em;color:#477f69}.auth-card h1{margin:18px 0 6px;font:600 34px/1.2 'Sora','Noto Sans SC',sans-serif;letter-spacing:-.04em}.intro,.switch{color:#66746f;font-size:14px}.auth-card form{display:grid;gap:10px;margin-top:30px}.auth-card label{margin-top:8px;font-size:13px;font-weight:600}.auth-card input{height:48px;padding:0 14px;border:1px solid #d7e0da;border-radius:5px;font:inherit}.auth-card input:focus{outline:2px solid #75ac91;outline-offset:1px}.auth-card button{height:48px;margin-top:12px;border:0;border-radius:5px;background:#176b4e;color:#fff;font:600 15px inherit;cursor:pointer}.auth-card button:disabled{opacity:.6;cursor:wait}.error{color:#a5332b;font-size:13px}.switch{margin-top:24px}.switch a{color:#176b4e;font-weight:600}
</style>
