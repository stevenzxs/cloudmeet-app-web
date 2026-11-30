<script setup lang="ts">
import { useRouter } from 'vue-router'
import { useAuthStore } from '../stores/auth'

const router = useRouter()
const auth = useAuthStore()
async function signOut(): Promise<void> {
  await auth.logout().catch(() => undefined)
  await router.replace('/login')
}
</script>

<template>
  <main class="pending-shell">
    <section class="pending-card" aria-labelledby="pending-title">
      <span class="mark" aria-hidden="true">···</span>
      <p class="eyebrow">ACCOUNT REVIEW</p>
      <h1 id="pending-title">注册已提交</h1>
      <p>你的账号正在等待管理员审批。审批完成后，你可以登录并使用会议功能。</p>
      <button type="button" @click="signOut">返回登录</button>
    </section>
  </main>
</template>

<style scoped>
.pending-shell{min-height:100vh;display:grid;place-items:center;padding:24px;background:#f4f5f1;color:#172b28;font-family:'Noto Sans SC',sans-serif}.pending-card{max-width:480px;padding:52px;background:white;border:1px solid #dce5df;border-radius:8px;text-align:center;box-shadow:0 24px 70px #1b45351a}.mark{display:grid;place-items:center;width:52px;height:52px;margin:auto auto 24px;border-radius:50%;background:#e8f2ec;color:#176b4e;font-size:25px;letter-spacing:2px}.eyebrow{font:600 11px 'Sora',sans-serif;letter-spacing:.16em;color:#477f69}.pending-card h1{margin:16px 0;font:600 30px 'Sora','Noto Sans SC',sans-serif}.pending-card p:not(.eyebrow){color:#66746f;line-height:1.8}.pending-card button{margin-top:22px;padding:12px 24px;border:0;border-radius:5px;background:#176b4e;color:#fff;font-weight:600;cursor:pointer}
</style>
