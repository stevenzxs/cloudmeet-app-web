<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { useRouter } from 'vue-router'
import { adminUsersApi, type AdminUser, type AdminUserPage } from '../api/adminUsersApi'
import type { AccountStatus } from '../api/authApi'
import { authActions, authProfile } from '../stores/auth'
import ConfirmDialog from '../components/ConfirmDialog.vue'

const router = useRouter()
const pageSize = 20
const users = ref<AdminUser[]>([])
const total = ref(0)
const page = ref(0)
const statusFilter = ref<AccountStatus | ''>('')
const searchInput = ref('')
const appliedSearch = ref('')
const loading = ref(false)
const saving = ref(false)
const error = ref('')
const success = ref('')
const temporaryPassword = ref('')
const createdAccount = ref('')
const confirmTarget = ref<{ user: AdminUser; action: 'approve' | 'reject' | 'disable' | 'enable' } | null>(null)
const passwordTarget = ref<AdminUser | null>(null)
const newPassword = ref('')
const passwordBusy = ref(false)
const createForm = ref({ account: '', englishName: '', chineseName: '' })
let requestSequence = 0
let disposed = false

const pageCount = computed(() => Math.max(1, Math.ceil(total.value / pageSize)))
const hasPrevious = computed(() => page.value > 0)
const hasNext = computed(() => page.value + 1 < pageCount.value)
const isPasswordLengthValid = (value: string): boolean => value.length >= 8 && new TextEncoder().encode(value).length <= 72

function clearTemporaryPassword(): void {
  temporaryPassword.value = ''
  createdAccount.value = ''
}

onBeforeUnmount(() => {
  disposed = true
  requestSequence += 1
  clearTemporaryPassword()
})

async function handleAuthorizationFailure(cause: unknown): Promise<boolean> {
  const message = cause instanceof Error ? cause.message : ''
  if (!/401|403|无效的会话|管理员/i.test(message)) return false
  await authActions.refreshCurrentUser()
  if (authProfile.value?.role !== 'ADMIN') await router.replace({ name: 'home' })
  return true
}

async function loadUsers(): Promise<void> {
  const sequence = ++requestSequence
  loading.value = true
  error.value = ''
  success.value = ''
  try {
    const result: AdminUserPage = await adminUsersApi.listUsers({
      status: statusFilter.value,
      q: appliedSearch.value,
      page: page.value,
      size: pageSize,
    })
    if (disposed || sequence !== requestSequence) return
    users.value = result.users
    total.value = result.total
    page.value = result.page
  } catch (cause) {
    if (disposed || sequence !== requestSequence) return
    users.value = []
    total.value = 0
    error.value = cause instanceof Error ? cause.message : '用户列表加载失败，请重试'
    await handleAuthorizationFailure(cause)
  } finally {
    if (!disposed && sequence === requestSequence) loading.value = false
  }
}

async function searchUsers(): Promise<void> {
  appliedSearch.value = searchInput.value.trim()
  page.value = 0
  await loadUsers()
}

async function changeStatusFilter(): Promise<void> {
  page.value = 0
  await loadUsers()
}

async function changePage(nextPage: number): Promise<void> {
  if (nextPage < 0 || nextPage >= pageCount.value || loading.value) return
  page.value = nextPage
  await loadUsers()
}

async function createUser(): Promise<void> {
  if (saving.value) return
  saving.value = true
  error.value = ''
  success.value = ''
  clearTemporaryPassword()
  try {
    const created = await adminUsersApi.createUser({
      account: createForm.value.account.trim(),
      englishName: createForm.value.englishName.trim(),
      chineseName: createForm.value.chineseName.trim(),
    })
    temporaryPassword.value = created.temporaryPassword ?? ''
    createdAccount.value = created.account
    createForm.value = { account: '', englishName: '', chineseName: '' }
    success.value = `已创建账号 ${created.account}`
    page.value = 0
    await loadUsers()
  } catch (cause) {
    error.value = cause instanceof Error ? cause.message : '创建用户失败，请重试'
    await handleAuthorizationFailure(cause)
  } finally {
    saving.value = false
  }
}

async function runAction(user: AdminUser, action: 'approve' | 'reject' | 'disable' | 'enable'): Promise<void> {
  confirmTarget.value = { user, action }
}

async function confirmAction(): Promise<void> {
  const target = confirmTarget.value
  confirmTarget.value = null
  if (!target) return
  const { user, action } = target
  const labels = { approve: '批准', reject: '拒绝', disable: '禁用', enable: '启用' }
  error.value = ''
  success.value = ''
  try {
    await adminUsersApi[`${action}User`](user.id)
    success.value = `账号 ${user.account} 已${labels[action]}`
    if (users.value.length === 1 && page.value > 0) page.value -= 1
    await loadUsers()
  } catch (cause) {
    error.value = cause instanceof Error ? cause.message : `${labels[action]}失败，请重试`
    await handleAuthorizationFailure(cause)
  }
}

async function resetPassword(user: AdminUser): Promise<void> {
  error.value = ''
  clearTemporaryPassword()
  try {
    const result = await adminUsersApi.resetPassword(user.id)
    temporaryPassword.value = result.temporaryPassword
    createdAccount.value = user.account
  } catch (cause) {
    error.value = cause instanceof Error ? cause.message : '重置密码失败，请重试'
    await handleAuthorizationFailure(cause)
  }
}

async function setPassword(): Promise<void> {
  if (!passwordTarget.value || !isPasswordLengthValid(newPassword.value) || passwordBusy.value) return
  passwordBusy.value = true
  error.value = ''
  try {
    await adminUsersApi.setPassword(passwordTarget.value.id, newPassword.value)
    success.value = `账号 ${passwordTarget.value.account} 的密码已更新`
    passwordTarget.value = null
    newPassword.value = ''
  } catch (cause) {
    error.value = cause instanceof Error ? cause.message : '修改密码失败，请重试'
    await handleAuthorizationFailure(cause)
  } finally { passwordBusy.value = false }
}

function statusLabel(status: AccountStatus): string {
  return ({ PENDING: '待审批', APPROVED: '已批准', REJECTED: '已拒绝', DISABLED: '已禁用' })[status]
}

watch([statusFilter], () => { void changeStatusFilter() })
onMounted(async () => {
  const profile = authProfile.value ?? await authActions.refreshCurrentUser()
  if (profile?.status !== 'APPROVED' || profile.role !== 'ADMIN') {
    await router.replace(profile?.status === 'APPROVED' ? { name: 'home' } : { name: 'login' })
    return
  }
  await loadUsers()
})
</script>

<template>
  <main class="admin-shell">
    <header class="page-header">
      <div>
        <p class="eyebrow">CLOUDMEET · ADMINISTRATION</p>
        <h1>用户管理</h1>
        <p class="intro">审核注册申请，管理会议平台账号。</p>
      </div>
      <RouterLink class="back-link" to="/">返回会议首页</RouterLink>
    </header>

    <section class="panel create-panel" aria-labelledby="create-title">
      <div class="section-heading">
        <div><p class="eyebrow">NEW ACCOUNT</p><h2 id="create-title">创建已批准账号</h2></div>
        <p>系统生成一次性临时密码，创建后请立即安全交付。</p>
      </div>
      <form class="create-form" @submit.prevent="createUser">
        <label>账号<input v-model="createForm.account" name="account" required maxlength="64" autocomplete="off"></label>
        <label>英文名<input v-model="createForm.englishName" name="englishName" required maxlength="100"></label>
        <label>中文名<input v-model="createForm.chineseName" name="chineseName" required maxlength="100"></label>
        <button class="primary-button" type="submit" :disabled="saving">{{ saving ? '正在创建…' : '创建账号' }}</button>
      </form>
      <div v-if="temporaryPassword" class="password-modal" role="alertdialog" aria-modal="true" aria-labelledby="temp-password-title">
        <h3 id="temp-password-title">{{ createdAccount }} 的临时密码</h3>
        <p>密码仅显示这一次，请立即安全保存。关闭后无法再次查看。</p>
        <code>{{ temporaryPassword }}</code>
        <button type="button" class="primary-button" @click="clearTemporaryPassword">已安全保存，关闭</button>
      </div>
    </section>

    <section class="panel users-panel" aria-labelledby="users-title">
      <div class="section-heading list-heading">
        <div><p class="eyebrow">ACCOUNTS</p><h2 id="users-title">账号列表 <span class="count">{{ total }}</span></h2></div>
        <form class="filters" @submit.prevent="searchUsers">
          <label class="visually-hidden" for="status-filter">按状态筛选</label>
          <select id="status-filter" v-model="statusFilter" name="status">
            <option value="">全部状态</option><option value="PENDING">待审批</option><option value="APPROVED">已批准</option><option value="REJECTED">已拒绝</option><option value="DISABLED">已禁用</option>
          </select>
          <label class="visually-hidden" for="user-search">搜索账号或姓名</label>
          <input id="user-search" v-model="searchInput" name="q" placeholder="搜索账号或姓名">
          <button type="submit" :disabled="loading">搜索</button>
        </form>
      </div>

      <p v-if="error" class="notice error" role="alert">{{ error }}</p>
      <p v-if="success" class="notice success" role="status">{{ success }}</p>
      <div class="table-wrap">
        <table>
          <thead><tr><th>账号</th><th>姓名</th><th>状态</th><th>角色</th><th>创建时间</th><th>操作</th></tr></thead>
          <tbody>
            <tr v-if="loading"><td colspan="6" class="empty-state">正在加载账号…</td></tr>
            <tr v-else-if="users.length === 0"><td colspan="6" class="empty-state">没有符合条件的账号</td></tr>
            <tr v-for="user in users" v-else :key="user.id">
              <td class="account-cell">{{ user.account }}<small v-if="user.mustChangePassword">需要修改临时密码</small></td>
              <td>{{ user.englishName }}<small>{{ user.chineseName }}</small></td>
              <td><span class="status" :class="`status--${user.status.toLowerCase()}`">{{ statusLabel(user.status) }}</span></td>
              <td>{{ user.role === 'ADMIN' ? '管理员' : '用户' }}</td>
              <td>{{ new Date(user.createdAt).toLocaleString() }}</td>
              <td class="actions">
                <button v-if="user.status === 'PENDING'" type="button" title="批准" aria-label="批准" @click="runAction(user, 'approve')">✓</button>
                <button v-if="user.status === 'PENDING'" type="button" title="拒绝" aria-label="拒绝" class="danger-link" @click="runAction(user, 'reject')">✕</button>
                <button v-if="user.status === 'APPROVED'" type="button" title="禁用" aria-label="禁用" class="danger-link" @click="runAction(user, 'disable')">⊘</button>
                <button v-if="user.status === 'DISABLED'" type="button" title="重新启用" aria-label="重新启用" @click="runAction(user, 'enable')">↻</button>
                <button type="button" title="重置密码" aria-label="重置密码" @click="resetPassword(user)">⟳</button>
                <button type="button" title="修改密码" aria-label="修改密码" @click="passwordTarget = user; newPassword = ''">⌁</button>
                <span v-if="!['PENDING', 'APPROVED', 'DISABLED'].includes(user.status)" class="muted">—</span>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
      <footer class="pagination" aria-label="用户列表分页">
        <span>第 {{ page + 1 }} / {{ pageCount }} 页</span>
        <div><button type="button" :disabled="!hasPrevious || loading" @click="changePage(page - 1)">上一页</button><button type="button" :disabled="!hasNext || loading" @click="changePage(page + 1)">下一页</button></div>
      </footer>
    </section>
    <ConfirmDialog :open="!!confirmTarget" title="确认账号操作" :message="confirmTarget ? `确定${({ approve: '批准', reject: '拒绝', disable: '禁用', enable: '启用' })[confirmTarget.action]}账号“${confirmTarget.user.account}”吗？` : ''" @confirm="confirmAction" @cancel="confirmTarget = null" />
    <div v-if="passwordTarget" class="password-modal" role="dialog" aria-modal="true" aria-labelledby="set-password-title">
      <h3 id="set-password-title">修改 {{ passwordTarget.account }} 的密码</h3>
      <label>新密码<input v-model="newPassword" type="password" autocomplete="new-password" minlength="8" maxlength="72" aria-describedby="password-rule"></label>
      <p id="password-rule">至少 8 个字符，最多 72 个 UTF-8 字节。</p>
      <div class="password-actions"><button type="button" @click="passwordTarget = null; newPassword = ''">取消</button><button type="button" :disabled="!isPasswordLengthValid(newPassword) || passwordBusy" @click="setPassword">保存新密码</button></div>
    </div>
  </main>
</template>

<style scoped>
.admin-shell{min-height:100vh;padding:48px clamp(20px,5vw,76px) 72px;background:var(--bg-0);color:var(--text-hi);font-family:var(--font-body)}.page-header,.section-heading,.list-heading,.pagination{display:flex;align-items:center;justify-content:space-between;gap:24px}.page-header{max-width:1280px;margin:0 auto 32px}.eyebrow{margin:0 0 10px;color:var(--accent);font:600 10px/1.4 var(--font-mono);letter-spacing:.16em}.page-header h1{margin:0;font:600 clamp(30px,4vw,42px)/1.1 var(--font-display);letter-spacing:-.04em}.intro{margin:10px 0 0;color:var(--text-mid)}.back-link{color:var(--accent);font-size:14px;font-weight:600;text-decoration:none}.panel{max-width:1280px;margin:0 auto 22px;padding:28px 32px;background:var(--panel-solid);border:1px solid var(--line);border-radius:var(--radius-md);box-shadow:var(--shadow-card)}.section-heading{margin-bottom:22px}.section-heading h2{margin:0;font-size:20px}.section-heading>p{max-width:420px;margin:0;color:var(--text-mid);font-size:13px}.section-heading .eyebrow{margin-bottom:6px}.create-form{display:grid;grid-template-columns:repeat(3,minmax(140px,1fr)) auto;align-items:end;gap:14px}.create-form label{display:grid;gap:8px;font-size:13px;font-weight:600}.create-form input,.filters input,.filters select{height:42px;padding:0 12px;border:1px solid var(--line-strong);border-radius:var(--radius-sm);background:var(--bg-1);color:var(--text-hi);font:inherit}.create-form input:focus,.filters input:focus,.filters select:focus{outline:2px solid var(--accent);outline-offset:1px}.primary-button,.filters button{height:42px;padding:0 18px;border:0;border-radius:var(--radius-sm);background:var(--accent-strong);color:#fff;font-weight:600;cursor:pointer}.primary-button:disabled,.filters button:disabled{opacity:.55;cursor:wait}.password-result{display:flex;justify-content:space-between;align-items:center;gap:16px;margin:20px 0 0;padding:14px 16px;border:1px solid var(--line-strong);border-radius:var(--radius-sm);background:var(--accent-soft);color:var(--text-hi);font-size:14px}.password-result code{margin-left:8px;padding:5px 8px;border-radius:4px;background:var(--bg-1);color:var(--text-hi);font-size:15px;user-select:all}.text-button{border:0;background:none;color:var(--accent);font-weight:600;cursor:pointer}.count{display:inline-grid;place-items:center;min-width:28px;height:24px;margin-left:6px;padding:0 7px;border-radius:20px;background:var(--accent-soft);color:var(--accent);font:600 12px var(--font-mono)}.filters{display:flex;gap:8px}.filters input{width:min(260px,28vw)}.filters select{min-width:140px}.notice{margin:0 0 16px;padding:11px 14px;border-radius:var(--radius-sm);font-size:14px}.notice.error{background:color-mix(in srgb,var(--danger) 14%,var(--panel-solid));color:var(--danger)}.notice.success{background:color-mix(in srgb,var(--ok) 14%,var(--panel-solid));color:var(--ok)}.table-wrap{overflow-x:auto}table{width:100%;border-collapse:collapse;text-align:left;font-size:13px}th{padding:13px 12px;border-bottom:1px solid var(--line-strong);color:var(--text-mid);font-size:11px;font-weight:600;letter-spacing:.04em}td{padding:15px 12px;border-bottom:1px solid var(--line);vertical-align:middle}td small{display:block;margin-top:4px;color:var(--text-low);font-size:11px}.account-cell{font-weight:600}.status{display:inline-block;padding:5px 9px;border-radius:20px;font-size:11px;font-weight:600}.status--pending{background:color-mix(in srgb,var(--warn) 16%,var(--panel-solid));color:var(--warn)}.status--approved{background:color-mix(in srgb,var(--ok) 16%,var(--panel-solid));color:var(--ok)}.status--rejected,.status--disabled{background:var(--bg-2);color:var(--text-mid)}.actions{white-space:nowrap}.actions button{margin-right:10px;padding:0;border:0;background:none;color:var(--accent);font:600 12px inherit;cursor:pointer}.actions .danger-link{color:var(--danger)}.muted,.empty-state,.pagination{color:var(--text-mid)}.empty-state{padding:38px;text-align:center}.pagination{padding-top:18px;font-size:12px}.pagination div{display:flex;gap:8px}.pagination button{padding:8px 12px;border:1px solid var(--line-strong);border-radius:var(--radius-sm);background:var(--bg-1);color:var(--text-hi);cursor:pointer}.pagination button:disabled{opacity:.45;cursor:not-allowed}.visually-hidden{position:absolute;width:1px;height:1px;padding:0;margin:-1px;overflow:hidden;clip:rect(0,0,0,0);white-space:nowrap;border:0}@media(max-width:850px){.create-form{grid-template-columns:repeat(2,minmax(0,1fr))}.list-heading{align-items:flex-start;flex-direction:column}.filters{width:100%}.filters input{flex:1}}@media(max-width:560px){.admin-shell{padding:28px 14px 48px}.panel{padding:20px 16px}.page-header{align-items:flex-start;flex-direction:column}.create-form{grid-template-columns:1fr}.filters{display:grid;grid-template-columns:1fr auto}.filters select{grid-column:1/-1}.filters input{width:100%}.password-result{align-items:flex-start;flex-direction:column}.section-heading>p{display:none}}
.password-modal{position:fixed;z-index:1000;inset:50% auto auto 50%;transform:translate(-50%,-50%);width:min(440px,calc(100vw - 32px));display:grid;gap:14px;padding:24px;background:var(--panel-solid);border:1px solid var(--line-strong);border-radius:var(--radius-md);box-shadow:var(--shadow-card)}.password-modal h3,.password-modal p{margin:0}.password-modal p{color:var(--text-mid);line-height:1.6}.password-modal code{padding:12px;background:var(--bg-1);border-radius:var(--radius-sm);font-size:18px;overflow-wrap:anywhere}.password-modal label{display:grid;gap:8px;font-size:13px}.password-modal input{height:42px;padding:0 12px;border:1px solid var(--line-strong);border-radius:var(--radius-sm);background:var(--bg-1);color:var(--text-hi);font:inherit}.password-actions{display:flex;justify-content:flex-end;gap:10px}.password-actions button{min-height:40px;padding:0 14px;border:1px solid var(--line-strong);border-radius:var(--radius-sm);background:var(--bg-1);color:var(--text-hi)}.password-actions button:last-child{background:var(--accent-strong);color:#fff}.password-actions button:disabled{opacity:.55}</style>
