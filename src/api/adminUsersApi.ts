import { del, get, post } from './request'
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

export const adminUsersApi = {
  listUsers(query: AdminUserQuery): Promise<AdminUserPage> {
    return get<AdminUserPage>('/admin/users', { ...query })
  },
  async createUser(input: CreateAdminUserInput): Promise<AdminUser> {
    return post<AdminUser, CreateAdminUserInput>('/admin/users', input, { headers: { repeatSubmit: false } })
  },
  async approveUser(id: string): Promise<void> {
    await post<void>(`/admin/users/${encodeURIComponent(id)}/approve`, undefined, { headers: { repeatSubmit: false } })
  },
  async rejectUser(id: string): Promise<void> {
    await post<void>(`/admin/users/${encodeURIComponent(id)}/reject`, undefined, { headers: { repeatSubmit: false } })
  },
  async disableUser(id: string): Promise<void> {
    await post<void>(`/admin/users/${encodeURIComponent(id)}/disable`, undefined, { headers: { repeatSubmit: false } })
  },
  async enableUser(id: string): Promise<void> {
    await post<void>(`/admin/users/${encodeURIComponent(id)}/enable`, undefined, { headers: { repeatSubmit: false } })
  },
  async resetPassword(id: string): Promise<AdminPasswordResponse> {
    return post<AdminPasswordResponse>(`/admin/users/${encodeURIComponent(id)}/reset-password`, undefined, { headers: { repeatSubmit: false } })
  },
  async setPassword(id: string, password: string): Promise<void> {
    await post<void, { password: string }>(`/admin/users/${encodeURIComponent(id)}/password`, { password }, { headers: { repeatSubmit: false } })
  },
  async deleteUser(id: string): Promise<void> {
    await del<void>(`/admin/users/${encodeURIComponent(id)}`, { headers: { repeatSubmit: false } })
  },
}
