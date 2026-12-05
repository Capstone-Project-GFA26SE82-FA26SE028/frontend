import axios from 'axios'
import { axiosClient } from '../../../../api/axiosClient'
import type { LoyaltyMembersResponse } from '../types/loyaltyMembers'

export async function getLoyaltyMembers(
  restaurantId: string,
  page: number,
  pageSize: number,
  search: string,
  signal: AbortSignal,
) {
  const { data } = await axiosClient.get<LoyaltyMembersResponse>(`/restaurants/${restaurantId}/loyalty/customers`, {
    params: { page, pageSize, ...(search.trim() ? { search: search.trim() } : {}) },
    signal,
  })
  if (!data.isSuccess || !data.result) throw new Error(data.message || 'Không thể tải danh sách thành viên.')
  return data.result
}

export function loyaltyMembersError(error: unknown): string {
  if (axios.isAxiosError(error)) {
    if (!error.response) return 'Không kết nối được máy chủ. Vui lòng thử lại.'
    const message = error.response.data?.message
    if (typeof message === 'string' && message.trim()) return message
  }
  return error instanceof Error ? error.message : 'Không thể tải danh sách thành viên.'
}
