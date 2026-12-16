import { del, get, put } from './request'

export interface AiProviderSettings {
  enabled: boolean
  source: 'compose' | 'admin'
  workspaceId?: string
  endpoint?: string
  model: string
  secretConfigured: boolean
}

export interface AdminAiSettings {
  asr: AiProviderSettings
  minutes: AiProviderSettings
}

export interface AsrSettingsUpdate { apiKey?: string; workspaceId: string; model: string }
export interface MinutesSettingsUpdate { apiKey?: string; endpoint: string; model: string }

const BASE = '/admin/system/ai-settings'

export const adminAiSettingsApi = {
  get(): Promise<AdminAiSettings> { return get<AdminAiSettings>(BASE) },
  saveAsr(value: AsrSettingsUpdate): Promise<void> { return put<void, AsrSettingsUpdate>(`${BASE}/asr`, value) },
  clearAsr(): Promise<void> { return del<void>(`${BASE}/asr`) },
  saveMinutes(value: MinutesSettingsUpdate): Promise<void> { return put<void, MinutesSettingsUpdate>(`${BASE}/minutes`, value) },
  clearMinutes(): Promise<void> { return del<void>(`${BASE}/minutes`) },
}
