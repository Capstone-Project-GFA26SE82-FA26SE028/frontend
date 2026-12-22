import axios from 'axios'
import { useQuery } from '@tanstack/react-query'
import { Link, Navigate, Outlet, useLocation } from 'react-router-dom'
import { useAppSelector } from '../../../../app/hooks'
import {
  getGuestAccess,
  qrToken,
  resolveTableQr,
  sessionError,
} from '../api/tableSessionApi'
import { useGuestReceipt } from '../../billing-feedback/hooks/useGuestReceipt'
import { PhoneEntryPage } from '../pages/PhoneEntryPage'
import { realtimePollInterval } from '../../../../lib/realtimeStatus'
export function CustomerSessionGate() {
  const table = useAppSelector((s) => s.customerSession.table)
  const { pathname, search, hash } = useLocation()
  const token = qrToken(hash, search)
  const incomingQr = !!token
  const validQr = /^[a-fA-F0-9]{64}$/.test(token)
  const resolved = useQuery({
    queryKey: ['customer-qr-resolve', token],
    queryFn: ({ signal }) => resolveTableQr(token, signal),
    enabled: !!table && validQr,
    retry: false,
    staleTime: 0,
    gcTime: 0,
    refetchOnWindowFocus: false,
  })
  const matchingTable = !incomingQr || resolved.data?.tableId === table?.tableId
  const access = useQuery({
    queryKey: ['customer-guest-access', table?.tableSessionId],
    queryFn: async ({ signal }) => {
      try {
        return await getGuestAccess(table!.tableSessionId, signal)
      } catch (error) {
        if (axios.isAxiosError(error) &&
          [401, 403, 404, 409].includes(error.response?.status ?? 0))
          return null
        throw error
      }
    },
    enabled: !!table && matchingTable,
    retry: false,
    staleTime: 0,
    refetchInterval: () => realtimePollInterval('tableSession', 60000),
  })
  const lostAccess = access.data === null
  const trackingPayment = ['/menu', '/orders'].includes(pathname)
  const receipt = useGuestReceipt(
    table?.tableSessionId ?? '',
    matchingTable && (trackingPayment || lostAccess),
    trackingPayment,
  )
  if (!table || (incomingQr && !validQr))
    return <PhoneEntryPage />
  if (incomingQr && resolved.isError) {
    if (
      axios.isAxiosError(resolved.error) &&
      [400, 403, 404, 409].includes(resolved.error.response?.status || 0)
    )
      return <PhoneEntryPage />
    return (
      <div className="space-y-3 p-8 text-center">
        <p role="alert">{sessionError(resolved.error)}</p>
        <button className="btn-primary" onClick={() => void resolved.refetch()}>
          Thử lại
        </button>
      </div>
    )
  }
  if (incomingQr && resolved.isPending)
    return (
      <p role="status" className="p-8 text-center">
        Đang kiểm tra bàn…
      </p>
    )
  if (!matchingTable) return <PhoneEntryPage />
  if (receipt.data && !receipt.isError) return <Navigate replace to={`/table-receipt/${table.tableSessionId}`} />
  if (lostAccess && !receipt.isFetched)
    return <p role="status" className="p-8 text-center">Đang kiểm tra hóa đơn…</p>
  if (lostAccess && !incomingQr)
    return (
      <main className="grid min-h-dvh place-items-center px-4 py-8">
        <section className="panel w-full max-w-md space-y-3 p-6 text-center">
          <h1 className="text-xl font-bold">Phiên bàn đã kết thúc hoặc hết hạn</h1>
          <Link to={`/table-receipt/${table.tableSessionId}`} className="btn-primary">Kiểm tra hóa đơn</Link>
          <Link to="/" className="block text-sm font-medium text-brand">Về trang chủ</Link>
        </section>
      </main>
    )
  if (access.isPending)
    return (
      <p role="status" className="p-8 text-center">
        Đang kiểm tra quyền truy cập bàn…
      </p>
    )
  if (access.isError) {
    if (
      axios.isAxiosError(access.error) &&
      [401, 403, 404, 409].includes(access.error.response?.status || 0)
    )
      return <PhoneEntryPage />
    return (
      <div className="space-y-3 p-8 text-center">
        <p role="alert">{sessionError(access.error)}</p>
        <button className="btn-primary" onClick={() => void access.refetch()}>
          Thử lại
        </button>
      </div>
    )
  }
  if (access.data?.tableSessionId !== table.tableSessionId)
    return <PhoneEntryPage />
  return <Outlet />
}
