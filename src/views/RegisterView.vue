<script setup lang="ts">
import { ref } from 'vue'
import { useRouter } from 'vue-router'
import { authApi } from '../api/authApi'

const router = useRouter()
const account = ref('')
const password = ref('')
const englishName = ref('')
const chineseName = ref('')
const busy = ref(false)
const error = ref('')

async function submit(): Promise<void> {
  if (busy.value) return
  busy.value = true
  error.value = ''
  try {
    const profile = await authApi.register({ account: account.value.trim(), password: password.value, englishName: englishName.value.trim(), chineseName: chineseName.value.trim() })
    await router.replace(profile.status === 'PENDING' ? '/pending-approval' : '/login')
  } catch (cause) {
    error.value = cause instanceof Error ? cause.message : '注册失败，请稍后重试'
  } finally {
    busy.value = false
  }
}
</script>

<template>
  <main class="auth-shell">
    <section class="auth-card" aria-labelledby="register-title">
      <p class="eyebrow">CLOUDMEET · NEW ACCOUNT</p>
      <h1 id="register-title">创建账号</h1>
      <p class="intro">提交后由管理员审批，通过后即可使用会议。</p>
      <form @submit.prevent="submit">
        <label for="username">账号</label><input id="username" v-model="account" name="username" autocomplete="username" required maxlength="64" pattern="[A-Za-z0-9._-]+">
        <label for="password">密码</label><input id="password" v-model="password" name="password" type="password" autocomplete="new-password" minlength="12" maxlength="128" required>
        <label for="englishName">英文名</label><input id="englishName" v-model="englishName" name="englishName" autocomplete="given-name" required maxlength="100">
        <label for="chineseName">中文名</label><input id="chineseName" v-model="chineseName" name="chineseName" required maxlength="100">
        <p v-if="error" class="error" role="alert">{{ error }}</p>
        <button type="submit" :disabled="busy">{{ busy ? '正在提交…' : '提交注册' }}</button>
      </form>
      <p class="switch">已有账号？ <RouterLink to="/login">登录</RouterLink></p>
    </section>
  </main>
</template>

<style scoped>
.auth-shell{min-height:100vh;display:grid;place-items:center;padding:24px;background:radial-gradient(ellipse at 75% 15%,#dceee8 0,transparent 40%),#f4f5f1;color:#172b28;font-family:'Noto Sans SC',sans-serif}.auth-card{width:min(100%,480px);padding:42px;background:#fff;border:1px solid #dce5df;border-radius:8px;box-shadow:0 24px 70px #1b45351a}.eyebrow{font:600 11px/1.4 'Sora',sans-serif;letter-spacing:.16em;color:#477f69}.auth-card h1{margin:18px 0 6px;font:600 32px/1.2 'Sora','Noto Sans SC',sans-serif}.intro,.switch{color:#66746f;font-size:14px}.auth-card form{display:grid;gap:9px;margin-top:24px}.auth-card label{margin-top:5px;font-size:13px;font-weight:600}.auth-card input{height:44px;padding:0 12px;border:1px solid #d7e0da;border-radius:5px;font:inherit}.auth-card input:focus{outline:2px solid #75ac91;outline-offset:1px}.auth-card button{height:46px;margin-top:12px;border:0;border-radius:5px;background:#176b4e;color:#fff;font-weight:600;cursor:pointer}.auth-card button:disabled{opacity:.6}.error{color:#a5332b;font-size:13px}.switch{margin-top:20px}.switch a{color:#176b4e;font-weight:600}
</style>
