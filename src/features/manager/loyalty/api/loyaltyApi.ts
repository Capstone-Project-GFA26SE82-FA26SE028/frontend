import axios from 'axios'
import { axiosClient } from '../../../../api/axiosClient'
import type { LoyaltyPolicy, LoyaltySettingsResponse, LoyaltyTier, PolicyInput, TierInput } from '../types/loyaltySettings'

function unwrap<T>(data: LoyaltySettingsResponse<T>): T {
  if (!data.isSuccess || data.result == null) {
    throw new Error(data.message || 'Không thể tải cấu hình thành viên.')
  }
  return data.result
}

const base = (restaurantId: string) => `/restaurants/${restaurantId}/loyalty`

export async function getTiers(restaurantId: string, signal: AbortSignal) {
  const { data } = await axiosClient.get<LoyaltySettingsResponse<LoyaltyTier[]>>(`${base(restaurantId)}/tiers`, { signal })
  return unwrap(data)
}

export async function getPolicy(restaurantId: string, signal: AbortSignal) {
  const { data } = await axiosClient.get<LoyaltySettingsResponse<LoyaltyPolicy>>(`${base(restaurantId)}/policy`, { signal })
  return unwrap(data)
}

export async function saveTier(restaurantId: string, values: TierInput, tierId?: string) {
  const { data } = await axiosClient.request<LoyaltySettingsResponse<LoyaltyTier>>({
    method: tierId ? 'put' : 'post',
    url: `${base(restaurantId)}/tiers${tierId ? `/${tierId}` : ''}`,
    data: values,
  })
  return unwrap(data)
}

export async function savePolicy(restaurantId: string, values: PolicyInput) {
  const { data } = await axiosClient.put<LoyaltySettingsResponse<LoyaltyPolicy>>(`${base(restaurantId)}/policy`, values)
  return unwrap(data)
}

export function loyaltyError(error: unknown): string {
  if (axios.isAxiosError(error)) {
    if (!error.response) return 'Không kết nối được máy chủ. Vui lòng thử lại.'
    const message = error.response.data?.message
    if (typeof message === 'string' && message.trim()) return message
  }
  return error instanceof Error ? error.message : 'Không thể lưu cấu hình thành viên.'
}
