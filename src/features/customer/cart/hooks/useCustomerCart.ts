import { useEffect, useRef } from 'react'
import {
  useMutation,
  useQuery,
  useQueryClient,
  useIsMutating,
} from '@tanstack/react-query'
import { useAppSelector } from '../../../../app/hooks'
import { getOrCreateCart, updateCart } from '../api/cartApi'
import { sameCartLine } from '../cartHelpers'
import type { CartAction, CustomerCart } from '../types/types'
export function useCustomerCart() {
  const table = useAppSelector((s) => s.customerSession.table)
  const sessionId = table?.tableSessionId
  const client = useQueryClient()
  const key = ['customer-cart', sessionId]
  const mutationKey = ['customer-cart-write', sessionId]
  const pending = useIsMutating({ mutationKey }) > 0
  const cart = useQuery({
    queryKey: key,
    queryFn: async ({ signal }) => {
      const loaded = await getOrCreateCart(sessionId!, signal)
      if (loaded.tableSessionId !== sessionId)
        throw new Error(
          'Giỏ hàng thuộc phiên bàn khác. Vui lòng quét lại mã QR tại bàn.',
        )
      return loaded
    },
    enabled: !!sessionId,
    retry: false,
    staleTime: 30000,
    refetchOnWindowFocus: false,
  })
  const mutation = useMutation({
    mutationKey,
    retry: false,
    onMutate: async () => {
      await client.cancelQueries({ queryKey: key, exact: true })
    },
    mutationFn: async (action: CartAction) => {
      const current = client.getQueryData<CustomerCart>(key)
      if (!sessionId || !current || current.tableSessionId !== sessionId)
        throw new Error('Vui lòng tải lại giỏ hàng trước khi thay đổi.')
      if (action.kind !== 'add' && action.version !== current.version)
        throw new Error('Giỏ hàng vừa thay đổi. Vui lòng tải lại trước khi lưu.')
      let items = current.items.map((line) => ({
        ...line,
        options: line.options.map((o) => ({ ...o })),
      }))
      if (action.kind === 'add') {
        const matching = items.find((line) => sameCartLine(line, action.line))
        if (matching) {
          const quantity = matching.quantity + action.line.quantity
          if (quantity > 1000)
            throw new Error('Số lượng tối đa cho mỗi dòng món là 1000 phần.')
          matching.quantity = quantity
        } else {
          if (items.length >= 100)
            throw new Error('Giỏ hàng chỉ chứa tối đa 100 dòng món.')
          items.push(action.line)
        }
      } else if (action.kind === 'clear') items = []
      else {
        if (!items[action.index])
          throw new Error('Dòng món này đã thay đổi. Vui lòng tải lại giỏ hàng.')
        if (action.kind === 'edit') {
          const editedLine = action.line
          const matchingLine = items.find(
            (line, index) => index !== action.index && sameCartLine(line, editedLine),
          )
          if (matchingLine && matchingLine.quantity + editedLine.quantity <= 1000) {
            matchingLine.quantity += editedLine.quantity
            items.splice(action.index, 1)
          } else {
            items[action.index] = editedLine
          }
        } else if (action.kind === 'remove' || action.quantity === 0)
          items.splice(action.index, 1)
        else items[action.index].quantity = action.quantity
      }
      return updateCart(sessionId, current, items)
    },
    onSuccess: (saved) => {
      client.setQueryData(key, saved)
    },
  })
  const erroredVersionRef = useRef<string | undefined>(undefined)
  useEffect(() => {
    if (mutation.isError) {
      if (erroredVersionRef.current === undefined) {
        erroredVersionRef.current = cart.data?.version
      } else if (
        cart.data?.version &&
        cart.data.version !== erroredVersionRef.current
      ) {
        erroredVersionRef.current = undefined
        mutation.reset()
      }
    } else {
      erroredVersionRef.current = undefined
    }
  }, [cart.data?.version, mutation])
  async function save(action: CartAction) {
    if (client.isMutating({ mutationKey }) > 0)
      throw new Error('Đang xử lý cập nhật giỏ hàng. Vui lòng đợi.')
    if (cart.isFetching || cart.isError || mutation.isError)
      throw new Error('Vui lòng tải lại giỏ hàng trước khi thay đổi.')
    return mutation.mutateAsync(action)
  }
  async function reload() {
    if (pending) return false
    const response = await cart.refetch()
    if (response.isSuccess) mutation.reset()
    return response.isSuccess
  }
  return { table, cart, save, reload, pending, mutation }
}
