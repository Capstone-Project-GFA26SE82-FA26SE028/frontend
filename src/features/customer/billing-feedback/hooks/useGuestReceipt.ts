import { useQuery } from '@tanstack/react-query'
import { getGuestReceipt } from '../api/guestReceiptApi'
import { realtimePollInterval } from '../../../../lib/realtimeStatus'

export function useGuestReceipt(sessionId: string, enabled = true, poll = false) {
  return useQuery({
    queryKey: ['customer', 'guest-receipt', sessionId],
    queryFn: ({ signal }) => getGuestReceipt(sessionId, signal),
    enabled: enabled && Boolean(sessionId),
    retry: false,
    refetchInterval: (query) =>
      poll && !query.state.data
        ? realtimePollInterval('tableSession', 15000)
        : false,
    gcTime: 0,
  })
}
