import { get } from './request'

export interface StatsGroup {
  count: number
  totalSeconds: number
}

export interface StatsUsers {
  total: number
  approved: number
  pending: number
  disabled: number
  rejected: number
}

export interface StatsOverview {
  running: StatsGroup
  scheduled: StatsGroup
  ended: StatsGroup
  users: StatsUsers
}

export const adminStatsApi = {
  overview(): Promise<StatsOverview> {
    return get<StatsOverview>('/admin/stats/overview')
  },
}

/** 秒数格式化为 "X 小时 Y 分钟"（不足 1 分钟显示秒）。 */
export function formatDuration(totalSeconds: number): string {
  const seconds = Math.max(0, Math.round(totalSeconds))
  const hours = Math.floor(seconds / 3600)
  const minutes = Math.floor((seconds % 3600) / 60)
  if (hours > 0) return `${hours} 小时 ${minutes} 分钟`
  if (minutes > 0) return `${minutes} 分钟`
  return `${seconds} 秒`
}
