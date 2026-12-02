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
const statusOptions = [
  { label: '全部状态', value: '' },
  { label: '待审批', value: 'PENDING' },
  { label: '已批准', value: 'APPROVED' },
  { label: '已拒绝', value: 'REJECTED' },
  { label: '已禁用', value: 'DISABLED' },
]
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
  <main class="nuxt-ui-page admin-shell min-h-screen px-4 py-8 sm:px-7 lg:px-10">
    <div class="mx-auto max-w-7xl">
    <header class="page-header mb-8 flex flex-col justify-between gap-5 sm:flex-row sm:items-end">
      <div>
        <p class="eyebrow mb-2">CLOUDMEET <span class="opacity-50">/</span> ADMINISTRATION</p>
        <h1 class="text-3xl font-semibold tracking-tight sm:text-4xl">用户管理</h1>
        <p class="intro mt-2">审核注册申请，管理会议平台账号。</p>
      </div>
      <UButton as="RouterLink" to="/" color="neutral" variant="outline" icon="i-lucide-arrow-left">返回会议首页</UButton>
    </header>

    <section class="panel create-panel mb-5 rounded-2xl border p-5 shadow-sm sm:p-7" aria-labelledby="create-title">
      <div class="section-heading mb-5 flex flex-col justify-between gap-2 sm:flex-row sm:items-end">
        <div><p class="eyebrow mb-1">NEW ACCOUNT</p><h2 id="create-title" class="text-xl font-semibold">创建已批准账号</h2></div>
        <p>系统生成一次性临时密码，创建后请立即安全交付。</p>
      </div>
      <form class="create-form grid gap-4 sm:grid-cols-2 xl:grid-cols-[repeat(3,minmax(0,1fr))_auto]" @submit.prevent="createUser">
        <label class="grid gap-2 text-sm font-medium">账号<UInput v-model="createForm.account" name="account" required maxlength="64" autocomplete="off" placeholder="登录账号" /></label>
        <label class="grid gap-2 text-sm font-medium">英文名<UInput v-model="createForm.englishName" name="englishName" required maxlength="100" placeholder="English name" /></label>
        <label class="grid gap-2 text-sm font-medium">中文名<UInput v-model="createForm.chineseName" name="chineseName" required maxlength="100" placeholder="中文姓名" /></label>
        <UButton class="self-end" type="submit" icon="i-lucide-user-round-plus" :loading="saving" :disabled="saving">{{ saving ? '正在创建…' : '创建账号' }}</UButton>
      </form>
      <div v-if="temporaryPassword" class="password-modal" role="alertdialog" aria-modal="true" aria-labelledby="temp-password-title">
        <UAlert color="success" variant="subtle" icon="i-lucide-key-round" title="临时密码已生成" :description="`${createdAccount} 的密码仅显示这一次，请安全保存。关闭后无法再次查看。`" />
        <code>{{ temporaryPassword }}</code>
        <UButton class="justify-self-end" @click="clearTemporaryPassword">已安全保存，关闭</UButton>
      </div>
    </section>

    <section class="panel users-panel overflow-hidden rounded-2xl border shadow-sm" aria-labelledby="users-title">
      <div class="section-heading list-heading flex flex-col justify-between gap-4 border-b p-5 sm:p-6 xl:flex-row xl:items-end">
        <div><p class="eyebrow mb-1">ACCOUNTS</p><h2 id="users-title" class="flex items-center gap-3 text-xl font-semibold">账号列表 <UBadge color="neutral" variant="subtle">{{ total }}</UBadge></h2></div>
        <form class="filters grid gap-2 sm:grid-cols-[minmax(150px,200px)_minmax(200px,1fr)_auto]" @submit.prevent="searchUsers">
          <label class="sr-only" for="status-filter">按状态筛选</label>
          <USelect id="status-filter" v-model="statusFilter" name="status" :items="statusOptions" value-key="value" label-key="label" aria-label="按状态筛选" />
          <label class="sr-only" for="user-search">搜索账号或姓名</label>
          <UInput id="user-search" v-model="searchInput" name="q" placeholder="搜索账号或姓名" icon="i-lucide-search" />
          <UButton type="submit" icon="i-lucide-search" :loading="loading" :disabled="loading">搜索</UButton>
        </form>
      </div>

      <div class="px-5 pt-4 sm:px-6">
        <UAlert v-if="error" color="error" variant="soft" :description="error" role="alert" />
        <UAlert v-if="success" class="mt-3" color="success" variant="soft" :description="success" role="status" />
      </div>
      <div class="table-wrap overflow-x-auto p-5 sm:p-6">
        <table class="w-full min-w-[900px] text-left text-sm">
          <thead><tr><th>账号</th><th>姓名</th><th>状态</th><th>角色</th><th>创建时间</th><th class="text-right">操作</th></tr></thead>
          <tbody>
            <tr v-if="loading"><td colspan="6" class="empty-state py-12 text-center">正在加载账号…</td></tr>
            <tr v-else-if="users.length === 0"><td colspan="6" class="empty-state py-12 text-center">没有符合条件的账号</td></tr>
            <tr v-for="user in users" v-else :key="user.id">
              <td class="account-cell">{{ user.account }}<small v-if="user.mustChangePassword">需要修改临时密码</small></td>
              <td>{{ user.englishName }}<small>{{ user.chineseName }}</small></td>
              <td><UBadge :color="({ PENDING: 'warning', APPROVED: 'success', REJECTED: 'error', DISABLED: 'neutral' })[user.status]" variant="subtle">{{ statusLabel(user.status) }}</UBadge></td>
              <td>{{ user.role === 'ADMIN' ? '管理员' : '用户' }}</td>
              <td>{{ new Date(user.createdAt).toLocaleString() }}</td>
              <td class="actions text-right">
                <UButton v-if="user.status === 'PENDING'" color="success" variant="ghost" icon="i-lucide-check" title="批准" aria-label="批准" @click="runAction(user, 'approve')" />
                <UButton v-if="user.status === 'PENDING'" color="error" variant="ghost" icon="i-lucide-x" title="拒绝" aria-label="拒绝" @click="runAction(user, 'reject')" />
                <UButton v-if="user.status === 'APPROVED'" color="error" variant="ghost" icon="i-lucide-ban" title="禁用" aria-label="禁用" @click="runAction(user, 'disable')" />
                <UButton v-if="user.status === 'DISABLED'" color="success" variant="ghost" icon="i-lucide-rotate-ccw" title="重新启用" aria-label="重新启用" @click="runAction(user, 'enable')" />
                <UButton color="neutral" variant="ghost" icon="i-lucide-key-round" title="重置密码" aria-label="重置密码" @click="resetPassword(user)" />
                <UButton color="neutral" variant="ghost" icon="i-lucide-pencil" title="修改密码" aria-label="修改密码" @click="passwordTarget = user; newPassword = ''" />
              </td>
            </tr>
          </tbody>
        </table>
      </div>
      <footer class="pagination flex flex-col gap-3 border-t px-5 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-6" aria-label="用户列表分页">
        <span>第 {{ page + 1 }} / {{ pageCount }} 页 <span class="muted">· 共 {{ total }} 个账号</span></span>
        <div class="flex gap-2"><UButton type="button" color="neutral" variant="outline" icon="i-lucide-chevron-left" :disabled="!hasPrevious || loading" @click="changePage(page - 1)">上一页</UButton><UButton type="button" color="neutral" variant="outline" trailing-icon="i-lucide-chevron-right" :disabled="!hasNext || loading" @click="changePage(page + 1)">下一页</UButton></div>
      </footer>
    </section>
    <ConfirmDialog :open="!!confirmTarget" title="确认账号操作" :message="confirmTarget ? `确定${({ approve: '批准', reject: '拒绝', disable: '禁用', enable: '启用' })[confirmTarget.action]}账号“${confirmTarget.user.account}”吗？` : ''" @confirm="confirmAction" @cancel="confirmTarget = null" />
    <div v-if="passwordTarget" class="password-modal" role="dialog" aria-modal="true" aria-labelledby="set-password-title">
      <h3 id="set-password-title">修改 {{ passwordTarget.account }} 的密码</h3>
      <label>新密码<input v-model="newPassword" type="password" autocomplete="new-password" minlength="8" maxlength="72" aria-describedby="password-rule"></label>
      <p id="password-rule">至少 8 个字符，最多 72 个 UTF-8 字节。</p>
      <div class="password-actions"><button type="button" @click="passwordTarget = null; newPassword = ''">取消</button><button type="button" :disabled="!isPasswordLengthValid(newPassword) || passwordBusy" @click="setPassword">保存新密码</button></div>
    </div>
    </div>
  </main>
</template>

<style scoped>
.admin-shell{background:var(--bg-0);color:var(--text-hi);font-family:var(--font-body)}
.eyebrow{color:var(--accent);font:600 10px/1.4 var(--font-mono);letter-spacing:.16em}
.intro,.section-heading>p,.muted{color:var(--text-mid)}
.panel{background:var(--panel-solid);border-color:var(--line);box-shadow:var(--shadow-card)}
.users-panel th,.users-panel td{padding:14px 12px;border-bottom:1px solid var(--line);white-space:nowrap}
.users-panel th{color:var(--text-mid);font-size:11px;font-weight:600;letter-spacing:.04em}
.users-panel td small{display:block;margin-top:4px;color:var(--text-low);font-size:11px}
.account-cell{font-family:var(--font-mono);font-weight:600}
.empty-state,.muted{color:var(--text-low)}
.password-modal{position:fixed;z-index:1000;inset:50% auto auto 50%;transform:translate(-50%,-50%);width:min(440px,calc(100vw - 32px));display:grid;gap:14px;padding:24px;background:var(--panel-solid);border:1px solid var(--line-strong);border-radius:var(--radius-md);box-shadow:var(--shadow-card)}
.password-modal code{padding:12px;background:var(--bg-1);border-radius:var(--radius-sm);font-size:18px;overflow-wrap:anywhere}
.password-modal label{display:grid;gap:8px;font-size:13px}
.password-modal input{height:42px;padding:0 12px;border:1px solid var(--line-strong);border-radius:var(--radius-sm);background:var(--bg-1);color:var(--text-hi);font:inherit}
.password-actions{display:flex;justify-content:flex-end;gap:10px}
.password-actions button{min-height:40px;padding:0 14px;border:1px solid var(--line-strong);border-radius:var(--radius-sm);background:var(--bg-1);color:var(--text-hi)}
.password-actions button:last-child{background:var(--accent-strong);color:#fff}
.password-actions button:disabled{opacity:.55}
</style>
