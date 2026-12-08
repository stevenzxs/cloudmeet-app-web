import { get } from './request'

export interface SystemMemory {
  usedBytes: number
  totalBytes: number
  percent: number
}

export interface SystemDisk {
  mount: string
  usedBytes: number
  totalBytes: number
  percent: number
}

export interface SystemNetwork {
  rxBytes: number
  txBytes: number
  rxPerSec: number
  txPerSec: number
}

export interface SystemMetrics {
  cpuPercent: number
  memory: SystemMemory
  disks: SystemDisk[]
  network: SystemNetwork
}

export type ServiceStatus = 'UP' | 'DOWN' | 'UNKNOWN'

export interface ServiceEntry {
  name: string
  status: ServiceStatus
  lastCheckAt: string | null
  restartCount: number
}

export interface ServicesResponse {
  services: ServiceEntry[]
}

export const adminOpsApi = {
  metrics(): Promise<SystemMetrics> {
    return get<SystemMetrics>('/admin/system/metrics')
  },
  services(): Promise<ServicesResponse> {
    return get<ServicesResponse>('/admin/system/services')
  },
}

/** 字节数格式化为 GB/MB/KB。 */
export function formatBytes(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes < 0) return '-'
  if (bytes >= 1024 ** 3) return `${(bytes / 1024 ** 3).toFixed(1)} GB`
  if (bytes >= 1024 ** 2) return `${(bytes / 1024 ** 2).toFixed(1)} MB`
  if (bytes >= 1024) return `${(bytes / 1024).toFixed(1)} KB`
  return `${Math.round(bytes)} B`
}

/** 速率格式化为 "X MB/s"。 */
export function formatRate(bytesPerSec: number): string {
  return `${formatBytes(bytesPerSec)}/s`
}
