import { readonly, ref } from 'vue'
import { authApi, type UserProfile } from '../api/authApi'
import { saveUser } from './user'

const profile = ref<UserProfile | null>(null)
let refreshInFlight: Promise<UserProfile | null> | null = null

export function useAuthStore() {
  async function refreshCurrentUser(): Promise<UserProfile | null> {
    if (refreshInFlight) return refreshInFlight
    refreshInFlight = authApi.me().then(user => {
      profile.value = user.status === 'APPROVED' ? user : null
      return profile.value
    }).catch(() => {
      profile.value = null
      return null
    }).finally(() => { refreshInFlight = null })
    return refreshInFlight
  }

  async function login(account: string, password: string): Promise<UserProfile> {
    const user = await authApi.login({ account, password })
    if (user.status !== 'APPROVED') {
      profile.value = null
      throw new Error('账号当前不可用，请查看账号状态')
    }
    if (user.chineseName?.trim()) await saveUser(user.chineseName)
    profile.value = user
    return user
  }

  async function logout(): Promise<void> {
    try { await authApi.logout() } finally { profile.value = null }
  }

  return { profile: readonly(profile), refreshCurrentUser, login, logout }
}

export { profile as authProfile }
export const authActions = { refreshCurrentUser: () => useAuthStore().refreshCurrentUser() }
