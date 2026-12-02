import { get, post } from './request'

export type AccountStatus = 'PENDING' | 'APPROVED' | 'REJECTED' | 'DISABLED'
export type AccountRole = 'USER' | 'ADMIN'

export interface UserProfile {
  id: string
  account: string
  englishName: string
  chineseName: string
  status: AccountStatus
  role: AccountRole
  createdAt: string
}

export interface RegistrationInput {
  account: string
  password: string
  englishName: string
  chineseName: string
}

export interface LoginInput {
  account: string
  password: string
}

export const authApi = {
  register(input: RegistrationInput): Promise<UserProfile> {
    return post<UserProfile, RegistrationInput>('/auth/register', input)
  },
  login(input: LoginInput): Promise<UserProfile> {
    return post<UserProfile, LoginInput>('/auth/login', input)
  },
  async logout(): Promise<void> {
    await post<void>('/auth/logout', undefined)
  },
  me(): Promise<UserProfile> {
    return get<UserProfile>('/auth/me')
  },
}
