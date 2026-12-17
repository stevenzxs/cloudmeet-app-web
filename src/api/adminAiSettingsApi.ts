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
  servicePlan?: ServicePlanSettings
}

export type MeetingServicePlan = 'BAILIAN' | 'MEETING_MANAGEMENT'
export interface ServicePlanSettings {
  plan: MeetingServicePlan
  source: 'compose' | 'admin'
  asrWebSocketUrl?: string
  summaryUrl?: string
  minutesUrl?: string
  configured: boolean
}
export interface ServicePlanSettingsUpdate {
  plan: MeetingServicePlan
  asrWebSocketUrl?: string
  summaryUrl?: string
  minutesUrl?: string
}

export interface AsrSettingsUpdate { apiKey?: string; workspaceId: string; model: string }
export interface MinutesSettingsUpdate { apiKey?: string; endpoint: string; model: string }
export interface UnifiedAiSettingsUpdate extends ServicePlanSettingsUpdate {
  asrApiKey?: string
  asrWorkspaceId: string
  asrModel: string
  minutesApiKey?: string
  minutesEndpoint: string
  minutesModel: string
}

const BASE = '/admin/system/ai-settings'

export const adminAiSettingsApi = {
  get(): Promise<AdminAiSettings> { return get<AdminAiSettings>(BASE) },
  saveAsr(value: AsrSettingsUpdate): Promise<void> { return put<void, AsrSettingsUpdate>(`${BASE}/asr`, value) },
  clearAsr(): Promise<void> { return del<void>(`${BASE}/asr`) },
  saveMinutes(value: MinutesSettingsUpdate): Promise<void> { return put<void, MinutesSettingsUpdate>(`${BASE}/minutes`, value) },
  clearMinutes(): Promise<void> { return del<void>(`${BASE}/minutes`) },
  saveServicePlan(value: ServicePlanSettingsUpdate): Promise<void> { return put<void, ServicePlanSettingsUpdate>(`${BASE}/service-plan`, value) },
  saveUnified(value: UnifiedAiSettingsUpdate): Promise<void> { return put<void, UnifiedAiSettingsUpdate>(`${BASE}/unified`, value) },
}
