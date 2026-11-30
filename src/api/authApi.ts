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

const csrfHeaderName = 'X-XSRF-TOKEN'

async function csrfHeaders(): Promise<Record<string, string>> {
  const { token } = await get<{ token: string }>('/auth/csrf')
  return token ? { [csrfHeaderName]: token } : {}
}

export const authApi = {
  register(input: RegistrationInput): Promise<UserProfile> {
    return csrfHeaders().then(headers => post<UserProfile, RegistrationInput>('/auth/register', input, { headers }))
  },
  login(input: LoginInput): Promise<UserProfile> {
    return csrfHeaders().then(headers => post<UserProfile, LoginInput>('/auth/login', input, { headers }))
  },
  async logout(): Promise<void> {
    const headers = await csrfHeaders()
    await post<void>('/auth/logout', undefined, { headers })
  },
  me(): Promise<UserProfile> {
    return get<UserProfile>('/auth/me')
  },
}
