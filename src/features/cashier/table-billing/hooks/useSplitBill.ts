import { useRef, useState } from 'react'
import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { isAxiosError } from 'axios'
import { cancelSessionItemCollection, createSessionItemCollection, previewSessionItemCollection } from '../api/jointBillApi'
import type { JointBill, JointBillInput, JointBillPreviewLine } from '../types/jointBill'

export function useSplitBill(restaurantId: string, input: JointBillInput, lines: JointBillPreviewLine[]) {
  const [quantities, setQuantities] = useState<Record<string, number>>({})
  const client = useQueryClient()
  const request = useRef<{ token: string; id: string } | null>(null)
  const items = Object.entries(quantities)
    .filter(([, quantity]) => quantity > 0)
    .map(([orderItemRef, quantity]) => ({ orderItemRef, quantity }))
  const quoteKey = ['cashier', 'joint-bill-preview', restaurantId, input, 'item-collection', items]
  const quote = useQuery({
    queryKey: quoteKey,
    queryFn: ({ signal }) => previewSessionItemCollection(restaurantId, input, items, signal),
    retry: false,
    placeholderData: keepPreviousData,
  })
  async function refresh() {
    setQuantities({})
    await client.invalidateQueries({ queryKey: ['cashier', 'joint-bill-preview', restaurantId] })
  }

  const create = useMutation({
    mutationFn: (token: string) => {
      if (!token) {
        throw new Error('Bản tạm tính thiếu mã xác nhận. Vui lòng tải lại và thử lại.')
      }
      const currentRequest = request.current
      const requestId = currentRequest?.token === token
        ? currentRequest.id
        : crypto.randomUUID()
      request.current = { token, id: requestId }
      return createSessionItemCollection(restaurantId, input, items, token, requestId)
    },
    onSuccess: refresh,
    onError: (error) => {
      const result = isAxiosError<{ result?: JointBill }>(error)
        ? error.response?.data.result
        : undefined
      if (result?.code === 'PreviewChanged' && result.preview.itemCollection) {
        client.setQueryData(quoteKey, result.preview.itemCollection)
        return
      }
      void quote.refetch()
    },
  })
  const cancel = useMutation({
    mutationFn: (id: string) => cancelSessionItemCollection(restaurantId, input, id),
    onSuccess: async () => {
      request.current = null
      create.reset()
      await refresh()
    },
  })
  const activeDraft = quote.data && !quote.isPlaceholderData ? quote.data.activeDraft : create.data
  const cancelledDraftId = cancel.isSuccess ? cancel.variables : undefined
  const draft = activeDraft?.status === 'Draft' && activeDraft.collectionId !== cancelledDraftId
    ? activeDraft
    : null
  const pending = create.isPending || cancel.isPending
  const limits = new Map(quote.data?.items.map((item) => [item.orderItemRef, item.availableQuantity ?? item.remainingQuantity]))
  const eligible = lines.filter((line) => (limits.get(line.orderItemId) ?? 0) > 0 || quantities[line.orderItemId] > 0)

  function createBill() {
    if (!quote.data?.previewToken) return
    cancel.reset()
    create.mutate(quote.data.previewToken)
  }

  const groups = new Map<string, JointBillPreviewLine[]>()
  for (const line of eligible) {
    const options = (line.item.options ?? []).map(option =>
      JSON.stringify([option.optionId, option.quantity, option.extraPrice])).sort()
    const key = JSON.stringify([line.tableSessionId, line.item.itemId, line.item.name, line.unitPrice, options])
    const group = groups.get(key) ?? []
    group.push(line)
    groups.set(key, group)
  }

  const choices = [...groups.values()].map(group => ({
    line: group[0],
    quantity: group.reduce((sum, line) => sum + (quantities[line.orderItemId] ?? 0), 0),
    limit: group.reduce((sum, line) => sum + (limits.get(line.orderItemId) ?? 0), 0),
    changeQuantity(delta: 1 | -1) {
      setQuantities(current => {
        const candidates = delta > 0 ? group : [...group].reverse()
        const target = candidates.find(({ orderItemId }) => {
          const selected = current[orderItemId] ?? 0
          return delta > 0 ? selected < (limits.get(orderItemId) ?? 0) : selected > 0
        })
        if (!target) return current
        const id = target.orderItemId
        return { ...current, [id]: (current[id] ?? 0) + delta }
      })
    },
  }))

  return {
    quote, draft, pending, choices, items,
    createBill, cancelBill: cancel.mutate, refresh, error: create.error ?? cancel.error,
  }
}
