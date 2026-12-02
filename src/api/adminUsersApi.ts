import { get, post } from './request'
import type { AccountRole, AccountStatus } from './authApi'

export interface AdminUser {
  id: string
  account: string
  englishName: string
  chineseName: string
  status: AccountStatus
  role: AccountRole
  createdAt: string
  mustChangePassword: boolean
  temporaryPassword: string | null
}

export interface AdminUserPage {
  users: AdminUser[]
  total: number
  page: number
  size: number
}

export interface AdminUserQuery {
  status?: AccountStatus | ''
  q?: string
  page: number
  size: number
}

export interface CreateAdminUserInput {
  account: string
  englishName: string
  chineseName: string
}

export interface AdminPasswordResponse { temporaryPassword: string }

function postCsrfHeaders(): Promise<Record<string, string>> {
  return get<{ token: string }>('/auth/csrf').then(({ token }): Record<string, string> => {
    if (!token) return {}
    return { 'X-XSRF-TOKEN': token }
  })
}

const mutationConfig = (headers: Record<string, string>) => ({
  headers: { ...headers, repeatSubmit: false },
})

export const adminUsersApi = {
  listUsers(query: AdminUserQuery): Promise<AdminUserPage> {
    return get<AdminUserPage>('/admin/users', { ...query })
  },
  async createUser(input: CreateAdminUserInput): Promise<AdminUser> {
    const headers = await postCsrfHeaders()
    return post<AdminUser, CreateAdminUserInput>('/admin/users', input, mutationConfig(headers))
  },
  async approveUser(id: string): Promise<void> {
    const headers = await postCsrfHeaders()
    await post<void>(`/admin/users/${encodeURIComponent(id)}/approve`, undefined, mutationConfig(headers))
  },
  async rejectUser(id: string): Promise<void> {
    const headers = await postCsrfHeaders()
    await post<void>(`/admin/users/${encodeURIComponent(id)}/reject`, undefined, mutationConfig(headers))
  },
  async disableUser(id: string): Promise<void> {
    const headers = await postCsrfHeaders()
    await post<void>(`/admin/users/${encodeURIComponent(id)}/disable`, undefined, mutationConfig(headers))
  },
  async enableUser(id: string): Promise<void> {
    const headers = await postCsrfHeaders()
    await post<void>(`/admin/users/${encodeURIComponent(id)}/enable`, undefined, mutationConfig(headers))
  },
  async resetPassword(id: string): Promise<AdminPasswordResponse> {
    const headers = await postCsrfHeaders()
    return post<AdminPasswordResponse>(`/admin/users/${encodeURIComponent(id)}/reset-password`, undefined, mutationConfig(headers))
  },
  async setPassword(id: string, password: string): Promise<void> {
    const headers = await postCsrfHeaders()
    await post<void, { password: string }>(`/admin/users/${encodeURIComponent(id)}/password`, { password }, mutationConfig(headers))
  },
}
