import axios from 'axios'
import { axiosClient } from '../../../../api/axiosClient'

import type {
  CashLedger,
  CashMovement,
  CashMovementInput,
  CashMovementShift,
} from '../types/types'

type CashMovementResponse<T> = {
  isSuccess: boolean
  message?: string | null
  result: T
}

function readResult<T>(data: CashMovementResponse<T>): T {
  if (!data.isSuccess || !data.result)
    throw new Error(data.message || 'Không thể xử lý giao dịch trong ca.')
  return data.result
}

export async function getCashLedger(
  shiftId: string,
  page: number,
  pageSize: number,
  signal: AbortSignal,
) {
  const { data } = await axiosClient.get<CashMovementResponse<CashLedger>>(
    `/cash-shifts/${shiftId}/movements`,
    { params: { page, pageSize }, signal },
  )
  return readResult(data)
}

export async function createCashMovement(
  shiftId: string,
  input: CashMovementInput,
  key: string,
) {
  const { data } = await axiosClient.post<CashMovementResponse<CashMovement>>(
    `/cash-shifts/${shiftId}/movements`,
    input,
    { headers: { 'Idempotency-Key': key } },
  )
  return readResult(data)
}

export function cashMovementError(error: unknown) {
  if (axios.isAxiosError(error)) {
    const message = error.response?.data?.message
    if (typeof message === 'string' && message.trim()) return message
    if (!error.response) return 'Không kết nối được máy chủ. Vui lòng thử lại.'
    return 'Không thể xử lý giao dịch trong ca.'
  }
  return error instanceof Error ? error.message : 'Không thể hoàn tất yêu cầu.'
}

export async function getCashMovementShift(
  restaurantId: string,
  signal: AbortSignal,
) {
  const { data } = await axiosClient.get<
    CashMovementResponse<{
      items: { cashRegisterId: string }[]
      totalCount: number
    }>
  >('/cash-registers', {
    params: { restaurantId, page: 1, pageSize: 2 },
    signal,
  })
  const registers = readResult(data)
  if (registers.totalCount > 1)
    throw new Error(
      'Nhà hàng có nhiều quầy thu ngân. Liên hệ quản lý để xác định quầy mặc định.',
    )
  const register = registers.items[0]
  if (!register) return { shift: null }
  try {
    const response = await axiosClient.get<
      CashMovementResponse<CashMovementShift>
    >(`/cash-registers/${register.cashRegisterId}/shifts/current`, { signal })
    return { shift: readResult(response.data) }
  } catch (error) {
    if (axios.isAxiosError(error) && error.response?.status === 404)
      return { shift: null }
    throw error
  }
}
