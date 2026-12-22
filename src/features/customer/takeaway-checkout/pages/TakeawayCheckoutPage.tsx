import { useRef, useState, type FormEvent } from 'react'
import { Link, useParams, useSearchParams } from 'react-router-dom'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { toast } from 'react-toastify'
import { useAppSelector } from '../../../../app/hooks'
import { Icon } from '../../../../components/Icon/Icon'
import { HomeHeader } from '../../../../components/HomeHeader/HomeHeader'
import { LocationMapPicker } from '../../../../components/LocationMapPicker/LocationMapPicker'
import { NotFoundPage } from '../../../../pages/NotFoundPage'
import { formatCurrency } from '../../../../utils/currency'
import {
  geocodeVietnamAddress,
  getCurrentBrowserCoordinates,
  resolveAddressSuggestion,
  reverseGeocodeCoordinates,
  type AddressSuggestion,
  type CoordinateBias,
} from '../../../../utils/geocoding'
import { useAddressSuggestions } from '../../../../utils/useAddressSuggestions'
import { getAllOnlineRestaurants } from '../../restaurants/api/restaurantApi'
import { takeawayOrderError } from '../api/takeawayOrderApi'
import { saveTakeawayPaymentReturn } from '../utils/takeawayPaymentReturn'
import { useDeliveryQuote, useTakeawayCheckout, useTakeawayOrder } from '../hooks/useTakeawayCheckout'
import { useRestaurantMenuRealtime } from '../../../notifications/utils/menuRealtimeSubscription'
import type { TakeawayDeliveryQuote } from '../types/types'
import { RefundAccountForm } from '../components/RefundAccountForm'
import { CancelTakeawayOrderModal } from '../../takeaway-orders/components/CancelTakeawayOrderModal'
import { cancelTakeawayOrder } from '../../takeaway-orders/api/takeawayOrdersApi'

const idPattern = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

export function TakeawayCheckoutPage() {
  const { restaurantId = '' } = useParams()
  const [params, setParams] = useSearchParams()
  const user = useAppSelector((state) => state.auth.session?.user)
  const orderId = params.get('order')
  const valid = idPattern.test(restaurantId) && (orderId === null || idPattern.test(orderId))
  const restaurant = restaurantId.toLowerCase()
  useRestaurantMenuRealtime(valid ? restaurant : undefined)
  if (!valid)
    return <NotFoundPage />

  const basePath = `/restaurants/${restaurant}`
  return (
    <div className="min-h-dvh bg-[#faf9f6] text-[#173e32]" lang="vi">
      <HomeHeader />
      <main className={`mx-auto w-full max-w-xl px-4 py-6 sm:px-6 ${orderId ? 'lg:max-w-6xl' : ''}`}>
        <Link
          className="inline-flex min-h-10 items-center gap-2 rounded-md text-sm font-semibold text-brand hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
          to={orderId ? '/takeaway-orders' : basePath + '/cart'}
        >
          <Icon name="chevron" size={16} className="rotate-180" />
          {orderId ? 'Về đơn của tôi' : 'Về giỏ hàng'}
        </Link>
        <h1 className="mb-5 mt-3 text-2xl font-bold">{orderId ? 'Đơn mang đi' : 'Đặt món mang đi'}</h1>
        {orderId ? (
          <TakeawayPayment key={orderId} restaurantId={restaurant} orderId={orderId} userId={user?.userId} />
        ) : (
          <PickupForm
            key={`${user?.userId}:${restaurant}`}
            restaurantId={restaurant}
            userId={user?.userId}
            onCreated={(id) => setParams({ order: id }, { replace: true })}
          />
        )}
      </main>
    </div>
  )
}

function PickupForm({ restaurantId, userId, onCreated }: {
  restaurantId: string
  userId?: string
  onCreated: (orderId: string) => void
}) {
  const [fulfillmentType, setFulfillmentType] = useState<'Pickup' | 'Delivery'>('Pickup')
  const [pickupName, setPickupName] = useState('')
  const [pickupPhone, setPickupPhone] = useState('')
  const [deliveryAddress, setDeliveryAddress] = useState('')
  const [deliveryLat, setDeliveryLat] = useState('')
  const [deliveryLng, setDeliveryLng] = useState('')
  const [deliveryNote, setDeliveryNote] = useState('')
  const [deliveryQuote, setDeliveryQuote] = useState<TakeawayDeliveryQuote | null>(null)
  const [geoPending, setGeoPending] = useState(false)
  const [addressFocused, setAddressFocused] = useState(false)
  const [showManualCoords, setShowManualCoords] = useState(false)
  const [approximateCoords, setApproximateCoords] = useState(false)
  const [validationError, setValidationError] = useState('')
  const latestLookup = useRef(0)
  const { cart, quote, canOrder, pending, error, retrying, submitOrder } =
    useTakeawayCheckout(restaurantId, userId, onCreated)
  const deliveryQuoteMutation = useDeliveryQuote(restaurantId)
  const restaurant = useQuery({
    queryKey: ['online-restaurant', restaurantId],
    queryFn: async ({ signal }) => {
      const list = await getAllOnlineRestaurants(signal)
      return list.items.find(
        (item) => item.restaurantId.toLowerCase() === restaurantId,
      ) ?? null
    },
    enabled: fulfillmentType === 'Delivery',
    retry: false,
    staleTime: 30000,
    refetchOnWindowFocus: false,
  })
  const restaurantBias: CoordinateBias | null =
    restaurant.data?.latitude != null && restaurant.data?.longitude != null
      ? { latitude: restaurant.data.latitude, longitude: restaurant.data.longitude }
      : null
  const { suggestions, searching, clearSuggestions } = useAddressSuggestions(
    deliveryAddress,
    fulfillmentType === 'Delivery' && addressFocused,
    restaurantBias,
  )

  const parsedLat = Number(deliveryLat)
  const parsedLng = Number(deliveryLng)
  const hasValidCoords =
    deliveryLat.trim() !== '' &&
    deliveryLng.trim() !== '' &&
    Number.isFinite(parsedLat) &&
    Number.isFinite(parsedLng) &&
    parsedLat >= -90 &&
    parsedLat <= 90 &&
    parsedLng >= -180 &&
    parsedLng <= 180

  function clearDeliveryQuote() {
    setDeliveryQuote(null)
    deliveryQuoteMutation.reset()
  }

  async function requestDeliveryQuote(
    addressOverride?: string,
    latOverride?: string,
    lngOverride?: string,
  ) {
    const address = (addressOverride ?? deliveryAddress).trim()
    const lat = Number(latOverride ?? deliveryLat)
    const lng = Number(lngOverride ?? deliveryLng)
    if (!address || !Number.isFinite(lat) || !Number.isFinite(lng) || lat < -90 || lat > 90 || lng < -180 || lng > 180) {
      setValidationError('Chưa xác định được tọa độ hợp lệ cho địa chỉ giao hàng. Hãy chọn địa chỉ gợi ý hoặc chỉnh tọa độ tay.')
      setShowManualCoords(true)
      return
    }
    setValidationError('')
    try {
      const result = await deliveryQuoteMutation.mutateAsync({
        deliveryAddress: address,
        deliveryLatitude: lat,
        deliveryLongitude: lng,
      })
      setDeliveryQuote(result)
    } catch (cause) {
      setValidationError(takeawayOrderError(cause))
    }
  }

  async function selectSuggestion(item: AddressSuggestion) {
    const token = ++latestLookup.current
    clearSuggestions()
    setAddressFocused(false)
    setShowManualCoords(false)
    setValidationError('')
    setDeliveryAddress(item.displayName)
    clearDeliveryQuote()
    setGeoPending(true)
    try {
      const resolved = await resolveAddressSuggestion(item, undefined, restaurantBias)
      if (token !== latestLookup.current) return
      if (!resolved) {
        setShowManualCoords(true)
        setValidationError('Không lấy được tọa độ cho gợi ý này. Hãy chọn trên bản đồ hoặc nhập tọa độ tay.')
        return
      }
      setDeliveryAddress(resolved.displayName || item.displayName)
      setDeliveryLat(resolved.latitude)
      setDeliveryLng(resolved.longitude)
      setApproximateCoords(!!resolved.isApproximate)
      await requestDeliveryQuote(resolved.displayName || item.displayName, resolved.latitude, resolved.longitude)
    } catch {
      if (token !== latestLookup.current) return
      setShowManualCoords(true)
      setValidationError('Không thể tra cứu tọa độ tự động. Hãy chọn điểm trên bản đồ.')
    } finally {
      if (token === latestLookup.current) {
        setGeoPending(false)
      }
    }
  }

  async function lookupCoordinatesFromAddress(autoQuote = true) {
    const query = deliveryAddress.trim()
    if (!query) {
      return
    }
    const token = ++latestLookup.current
    setValidationError('')
    setGeoPending(true)
    try {
      const found = await geocodeVietnamAddress(query, undefined, restaurantBias)
      if (token !== latestLookup.current) return
      if (!found) {
        setShowManualCoords(true)
        setValidationError('Không tự tìm thấy tọa độ cho địa chỉ này. Hãy chọn gợi ý hoặc chấm trực tiếp trên bản đồ.')
        return
      }
      setDeliveryLat(found.latitude)
      setDeliveryLng(found.longitude)
      setApproximateCoords(!!found.isApproximate)
      clearDeliveryQuote()
      if (autoQuote) {
        await requestDeliveryQuote(query, found.latitude, found.longitude)
      }
    } catch {
      if (token !== latestLookup.current) return
      setShowManualCoords(true)
      setValidationError('Không thể tra cứu tọa độ tự động. Vui lòng chấm trên bản đồ hoặc nhập tọa độ tay.')
    } finally {
      if (token === latestLookup.current) {
        setGeoPending(false)
      }
    }
  }

  async function fillCurrentLocation() {
    const token = ++latestLookup.current
    clearSuggestions()
    setAddressFocused(false)
    setValidationError('')
    setGeoPending(true)
    try {
      const coords = await getCurrentBrowserCoordinates()
      if (token !== latestLookup.current) return
      setDeliveryLat(coords.latitude)
      setDeliveryLng(coords.longitude)
      setApproximateCoords(false)
      clearDeliveryQuote()

      const resolved = await reverseGeocodeCoordinates(
        Number(coords.latitude),
        Number(coords.longitude),
      ).catch(() => null)
      if (token !== latestLookup.current) return
      const nextAddress = resolved || deliveryAddress.trim()
      if (resolved) {
        setDeliveryAddress(resolved)
      }

      if (nextAddress) {
        await requestDeliveryQuote(nextAddress, coords.latitude, coords.longitude)
      } else {
        setValidationError('Đã lấy tọa độ GPS nhưng chưa xác định được tên đường. Hãy nhập địa chỉ giao hàng để tính phí Lalamove.')
      }
    } catch (cause) {
      if (token !== latestLookup.current) return
      setShowManualCoords(true)
      setValidationError(cause instanceof Error ? cause.message : 'Không thể truy cập vị trí hiện tại.')
    } finally {
      if (token === latestLookup.current) {
        setGeoPending(false)
      }
    }
  }

  async function pickMapCoordinates(coords: { latitude: string; longitude: string }) {
    const token = ++latestLookup.current
    clearSuggestions()
    setAddressFocused(false)
    setValidationError('')
    setDeliveryLat(coords.latitude)
    setDeliveryLng(coords.longitude)
    setApproximateCoords(false)
    clearDeliveryQuote()

    let nextAddress = deliveryAddress.trim()
    if (!nextAddress) {
      const resolved = await reverseGeocodeCoordinates(
        Number(coords.latitude),
        Number(coords.longitude),
      ).catch(() => null)
      if (token !== latestLookup.current) return
      if (resolved) {
        nextAddress = resolved
        setDeliveryAddress(resolved)
      }
    }

    if (nextAddress) {
      await requestDeliveryQuote(nextAddress, coords.latitude, coords.longitude)
    }
  }

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const name = pickupName.trim()
    const phone = pickupPhone.trim()
    if (!name || !/^\+?\d{8,19}$|^\d{20}$/.test(phone)) {
      setValidationError('Nhập tên và số điện thoại hợp lệ của người nhận món.')
      return
    }
    if (fulfillmentType === 'Delivery') {
      const address = deliveryAddress.trim()
      if (!address) {
        setValidationError('Vui lòng nhập địa chỉ giao hàng.')
        return
      }
      if (!hasValidCoords) {
        void lookupCoordinatesFromAddress(true)
        return
      }
      if (!deliveryQuote) {
        void requestDeliveryQuote(address, deliveryLat, deliveryLng)
        return
      }
      setValidationError('')
      void submitOrder({
        pickupName: name,
        pickupPhone: phone,
        fulfillmentType: 'Delivery',
        deliveryAddress: address,
        deliveryLatitude: parsedLat,
        deliveryLongitude: parsedLng,
        deliveryNote: deliveryNote.trim() || undefined,
        deliveryQuotationId: deliveryQuote.quotationId,
      })
      return
    }
    setValidationError('')
    void submitOrder({
      pickupName: name,
      pickupPhone: phone,
      fulfillmentType: 'Pickup',
    })
  }

  if (cart.isPending && !retrying) return <p role="status">Đang tải giỏ hàng…</p>

  const itemsTotal = quote?.totalAmount ?? 0
  const shippingFee = fulfillmentType === 'Delivery' ? (deliveryQuote?.feeAmount ?? 0) : 0

  return (
    <form className="panel space-y-5 p-5 sm:p-6" onSubmit={(event) => void submit(event)}>
      <h2 className="text-lg font-semibold">Thông tin nhận món</h2>
      <div className="grid grid-cols-2 gap-2" role="radiogroup" aria-label="Hình thức nhận món">
        {([
          ['Pickup', 'Nhận tại quán'],
          ['Delivery', 'Giao qua Lalamove'],
        ] as const).map(([value, label]) => (
          <button
            key={value}
            type="button"
            role="radio"
            aria-checked={fulfillmentType === value}
            disabled={pending || retrying}
            onClick={() => {
              setFulfillmentType(value)
              setValidationError('')
            }}
            className={`min-h-11 rounded-xl border px-3 py-2 text-sm font-semibold transition-colors ${
              fulfillmentType === value
                ? 'border-brand bg-mint text-brand'
                : 'border-stone-200 bg-white text-muted hover:border-stone-300'
            }`}
          >
            {label}
          </button>
        ))}
      </div>
      <p className="text-sm text-muted">
        {fulfillmentType === 'Delivery'
          ? 'Thanh toán món và phí giao hàng qua PayOS, tài xế Lalamove sẽ giao tới địa chỉ của bạn.'
          : 'Thanh toán qua PayOS và đến nhà hàng nhận món.'}
      </p>
      <label className="block text-sm font-medium">
        Tên người nhận
        <input className="field mt-2" autoComplete="name" maxLength={100} required value={pickupName} onChange={(event) => setPickupName(event.target.value)} disabled={pending || retrying} />
      </label>
      <label className="block text-sm font-medium">
        Số điện thoại
        <input className="field mt-2" type="tel" autoComplete="tel" maxLength={20} required value={pickupPhone} onChange={(event) => setPickupPhone(event.target.value)} disabled={pending || retrying} />
      </label>
      {fulfillmentType === 'Delivery' && (
        <div className="space-y-4 rounded-xl border border-stone-200 bg-stone-50/70 p-4">
          <div className="relative">
            <label className="block text-sm font-medium">
              Địa chỉ giao hàng
              <input
                className="field mt-2"
                maxLength={500}
                required
                placeholder="Số nhà, tên đường, phường/xã, quận/huyện, thành phố"
                value={deliveryAddress}
                onFocus={() => setAddressFocused(true)}
                onBlur={() => {
                  setAddressFocused(false)
                  if (deliveryAddress.trim().length >= 5 && !hasValidCoords && !geoPending) {
                    void lookupCoordinatesFromAddress(true)
                  }
                }}
                onChange={(event) => {
                  setDeliveryAddress(event.target.value)
                  setDeliveryLat('')
                  setDeliveryLng('')
                  setApproximateCoords(false)
                  clearDeliveryQuote()
                }}
                disabled={pending || retrying}
              />
            </label>
            {addressFocused && (searching || suggestions.length > 0) && (
              <div className="absolute right-0 left-0 z-20 mt-1 max-h-56 overflow-y-auto rounded-xl border border-stone-200 bg-white py-1 shadow-lg">
                {searching && (
                  <p className="px-3 py-2 text-xs text-muted">Đang tìm địa chỉ gợi ý…</p>
                )}
                {suggestions.map((item, idx) => (
                  <button
                    key={`${item.placeId ?? ''}:${item.latitude ?? ''},${item.longitude ?? ''}:${idx}`}
                    type="button"
                    onMouseDown={(event) => {
                      event.preventDefault()
                      void selectSuggestion(item)
                    }}
                    className="block w-full px-3 py-2 text-left text-xs text-stone-800 hover:bg-emerald-50"
                  >
                    {item.displayName}
                  </button>
                ))}
              </div>
            )}
          </div>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                className="btn-secondary text-xs"
                disabled={pending || retrying || geoPending}
                onClick={() => void fillCurrentLocation()}
              >
                {geoPending ? 'Đang định vị…' : 'Dùng vị trí hiện tại'}
              </button>
              <button
                type="button"
                className="btn-secondary text-xs"
                disabled={pending || retrying || geoPending || !deliveryAddress.trim()}
                onClick={() => void lookupCoordinatesFromAddress(true)}
              >
                {geoPending ? 'Đang tìm…' : 'Tìm tọa độ từ địa chỉ'}
              </button>
              {hasValidCoords && !deliveryQuote && !deliveryQuoteMutation.isPending && (
                <button
                  type="button"
                  className="btn-secondary text-xs"
                  disabled={pending || retrying}
                  onClick={() => void requestDeliveryQuote()}
                >
                  Tính lại phí Lalamove
                </button>
              )}
            </div>
            <button
              type="button"
              className="text-xs font-medium text-muted underline hover:text-brand"
              onClick={() => setShowManualCoords((prev) => !prev)}
            >
              {showManualCoords ? 'Ẩn tọa độ' : 'Chỉnh tọa độ tay'}
            </button>
          </div>
          {(geoPending || deliveryQuoteMutation.isPending || hasValidCoords) && (
            <p className="text-xs text-muted">
              {geoPending
                ? 'Đang tự động định vị địa chỉ…'
                : deliveryQuoteMutation.isPending
                  ? 'Đang tính phí giao Lalamove…'
                  : approximateCoords
                    ? `Đã định vị gần đúng theo tên đường (${parsedLat.toFixed(4)}, ${parsedLng.toFixed(4)}) — hãy kéo ghim trên bản đồ tới đúng nhà bạn.`
                    : `Đã định vị điểm giao (${parsedLat.toFixed(4)}, ${parsedLng.toFixed(4)})`}
            </p>
          )}
          <LocationMapPicker
            latitude={hasValidCoords ? parsedLat : null}
            longitude={hasValidCoords ? parsedLng : null}
            bias={restaurantBias}
            disabled={pending || retrying}
            onPick={(coords) => void pickMapCoordinates(coords)}
          />
          {showManualCoords && (
            <div className="grid grid-cols-2 gap-3 border-t border-stone-200 pt-3">
              <label className="block text-xs font-medium">
                Vĩ độ (Latitude)
                <input
                  className="field mt-1 text-sm"
                  type="text"
                  inputMode="decimal"
                  placeholder="21.028511"
                  value={deliveryLat}
                  onChange={(event) => {
                    setDeliveryLat(event.target.value)
                    clearDeliveryQuote()
                  }}
                  disabled={pending || retrying}
                />
              </label>
              <label className="block text-xs font-medium">
                Kinh độ (Longitude)
                <input
                  className="field mt-1 text-sm"
                  type="text"
                  inputMode="decimal"
                  placeholder="105.804817"
                  value={deliveryLng}
                  onChange={(event) => {
                    setDeliveryLng(event.target.value)
                    clearDeliveryQuote()
                  }}
                  disabled={pending || retrying}
                />
              </label>
            </div>
          )}
          <label className="block text-sm font-medium">
            Ghi chú cho tài xế (tùy chọn)
            <input
              className="field mt-2"
              maxLength={500}
              placeholder="Ví dụ: Giao sảnh A, gọi trước khi đến"
              value={deliveryNote}
              onChange={(event) => setDeliveryNote(event.target.value)}
              disabled={pending || retrying}
            />
          </label>
          {deliveryQuote && (
            <div className="rounded-lg bg-emerald-50 p-3 text-xs text-emerald-900">
              <div className="flex items-center justify-between gap-2 font-semibold">
                <span>Phí Lalamove ({deliveryQuote.serviceType})</span>
                <span>{formatCurrency(deliveryQuote.feeAmount)}</span>
              </div>
              {deliveryQuote.distanceMeters != null && (
                <p className="mt-1 text-emerald-800">
                  Khoảng cách ước tính: {(deliveryQuote.distanceMeters / 1000).toFixed(2)} km
                </p>
              )}
            </div>
          )}
        </div>
      )}
      {quote?.isValid && quote.totalAmount != null && (
        <div className="space-y-2 border-t border-stone-200 pt-4 text-sm">
          <div className="flex items-center justify-between gap-4">
            <span>Tạm tính món</span>
            <span>{formatCurrency(itemsTotal)}</span>
          </div>
          {fulfillmentType === 'Delivery' && (
            <div className="flex items-center justify-between gap-4">
              <span>Phí giao hàng Lalamove</span>
              <span>{deliveryQuote ? formatCurrency(shippingFee) : 'Chưa tính'}</span>
            </div>
          )}
          <div className="flex items-center justify-between gap-4 border-t border-stone-100 pt-2 text-base">
            <span className="font-semibold">Tổng thanh toán</span>
            <strong className="text-brand">{formatCurrency(itemsTotal + shippingFee)}</strong>
          </div>
        </div>
      )}
      {!canOrder && !retrying && !cart.isFetching && (
        <p role="alert" className="text-sm text-amber-800">
          {cart.isError ? 'Chưa tải được giỏ hàng.' : quote?.message || 'Giỏ hàng chưa sẵn sàng để đặt món.'}
        </p>
      )}
      {(validationError || error) && <p role="alert" className="rounded-xl bg-rose-50 p-3 text-sm text-rose-800">{validationError || error}</p>}
      <button
        className="btn-primary w-full"
        type="submit"
        disabled={pending || (!canOrder && !retrying) || (fulfillmentType === 'Delivery' && !deliveryQuote && !retrying)}
      >
        {pending ? 'Đang đặt món…' : retrying ? 'Thử lại yêu cầu đặt món' : 'Đặt món và thanh toán'}
      </button>
    </form>
  )
}

function TakeawayPayment({ restaurantId, orderId, userId }: { restaurantId: string; orderId: string; userId?: string }) {
  const queryClient = useQueryClient()
  const order = useTakeawayOrder(restaurantId, orderId, userId)
  const [showCancelModal, setShowCancelModal] = useState(false)
  const cancellation = useMutation({
    mutationFn: (reason?: string) => cancelTakeawayOrder(restaurantId, orderId, reason),
    onSuccess: (result) => {
      setShowCancelModal(false)
      if (result.paymentStatus === 'RefundPending') {
        toast.success('Đã hủy đơn. Vui lòng nhập tài khoản ngân hàng để nhận hoàn tiền.')
      } else {
        toast.success(result.status === 'Cancelled' ? 'Đã hủy đơn.' : 'Đã gửi yêu cầu hủy đơn.')
      }
    },
    onSettled: () => Promise.all([
      queryClient.invalidateQueries({ queryKey: ['takeaway-order', userId, restaurantId, orderId] }),
      queryClient.invalidateQueries({ queryKey: ['takeaway-orders', userId] }),
    ]),
  })
  const detail = order.data
  const awaitingPayment = detail?.status === 'PendingPayment'
  const canCancel = detail?.status === 'PendingPayment' || detail?.status === 'PendingConfirmation'
  const statusLabels: Record<string, string> = {
    PendingPayment: 'Chờ thanh toán',
    PendingConfirmation: 'Chờ nhà hàng xác nhận',
    Accepted: 'Đã xác nhận',
    Cooking: 'Đang chuẩn bị',
    ReadyForPickup: detail?.fulfillmentType === 'Delivery' ? 'Món đã xong, chờ giao hàng' : 'Sẵn sàng nhận món',
    Completed: detail?.fulfillmentType === 'Delivery' ? 'Đã giao hàng' : 'Đã nhận món',
    Cancelled: 'Đã hủy',
    Rejected: 'Nhà hàng đã từ chối',
  }
  const deliveryLabels: Record<string, string> = {
    PendingDispatch: 'Chờ nhà hàng gọi tài xế Lalamove',
    ASSIGNING_DRIVER: 'Đang tìm tài xế Lalamove',
    ON_GOING: 'Tài xế đang đến quán lấy món',
    PICKED_UP: 'Tài xế đang giao hàng cho bạn',
    COMPLETED: 'Giao hàng thành công',
    CANCELED: 'Cuốc giao hàng đã hủy',
    REJECTED: 'Đơn giao bị từ chối',
    EXPIRED: 'Hết thời gian tìm tài xế',
  }
  const checkoutUrl = awaitingPayment && /^https:\/\//i.test(detail.checkoutUrl ?? '') ? detail.checkoutUrl : null
  const shareLink = detail?.delivery?.shareLink && /^https:\/\//i.test(detail.delivery.shareLink)
    ? detail.delivery.shareLink
    : null

  return (
    <section className="panel space-y-4 p-5 sm:p-6">
      {order.isPending && <p role="status">Đang tải đơn hàng…</p>}
      {order.isError && (
        <div className="space-y-2">
          <p role="alert" className="text-sm text-rose-800">{takeawayOrderError(order.error)}</p>
          <button className="btn-secondary" type="button" disabled={order.isFetching} onClick={() => void order.refetch()}>
            Thử lại
          </button>
        </div>
      )}
      {detail && (
        <>
          <p className="break-all text-sm text-muted">{detail.orderNumber}</p>
          <h2 className="text-lg font-semibold">{statusLabels[detail.status] ?? 'Đang cập nhật trạng thái đơn'}</h2>
          {(detail.status === 'Rejected' || detail.status === 'Cancelled') && detail.cancellationReason?.trim() && (
            <div className="space-y-1 rounded-xl bg-stone-50 p-4 text-sm">
              <h3 className="font-semibold">{detail.status === 'Rejected' ? 'Lý do từ chối' : 'Lý do hủy đơn'}</h3>
              <p className="whitespace-pre-wrap break-words text-muted">{detail.cancellationReason.trim()}</p>
            </div>
          )}
          {detail.paymentStatus === 'Paid' && <p className="text-sm font-medium text-emerald-800">Đã thanh toán</p>}
          {detail.paymentStatus === 'RefundPending' && (
            <p className="text-sm font-medium text-amber-800">Chờ hoàn tiền</p>
          )}
          {detail.paymentStatus === 'Refunded' && (
            <div className="space-y-2 rounded-xl bg-emerald-50 p-4 text-sm text-emerald-800">
              <p className="font-semibold">Đã hoàn tiền</p>
              {detail.refundEvidence && URL.canParse(detail.refundEvidence) && new URL(detail.refundEvidence).protocol === 'https:' && (
                <a className="underline" href={detail.refundEvidence} target="_blank" rel="noreferrer">Xem biên lai hoàn tiền</a>
              )}
            </div>
          )}
          {!!detail.items?.length && (
            <section className="border-t border-stone-100 pt-4">
              <h3 className="text-sm font-semibold">Món đã đặt</h3>
              <ul className="mt-1 divide-y divide-stone-100">
                {detail.items.map((item) => (
                  <li key={item.orderItemId} className="flex items-start justify-between gap-3 py-3 text-sm">
                    <div className="min-w-0">
                      <p className="break-words font-medium">{item.quantity} × {item.nameSnapshot}</p>
                      {!!item.options.length && (
                        <p className="mt-1 text-muted">
                          {item.options.map((option) => option.quantity > 1 ? `${option.name} × ${option.quantity}` : option.name).join(', ')}
                        </p>
                      )}
                      {item.note && <p className="mt-1 break-words text-muted">Ghi chú: {item.note}</p>}
                    </div>
                    <span className="shrink-0 font-medium">{formatCurrency(item.lineTotal)}</span>
                  </li>
                ))}
              </ul>
            </section>
          )}
          <div className="space-y-2 border-t border-stone-100 pt-4">
            {detail.fulfillmentType === 'Delivery' && (
              <div className="flex items-center justify-between gap-3 text-sm text-muted">
                <span>Phí giao hàng Lalamove</span>
                <span>{formatCurrency(detail.deliveryFee ?? detail.delivery?.feeAmount ?? 0)}</span>
              </div>
            )}
            <div className="flex items-center justify-between gap-3">
              <span className="font-medium">Tổng tiền</span>
              <strong className="text-xl text-brand">{formatCurrency(detail.totalAmount)}</strong>
            </div>
          </div>
          {detail.fulfillmentType === 'Delivery' && (
            <section className="space-y-2 rounded-xl border border-stone-200 bg-stone-50 p-4 text-sm">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="font-semibold">Giao hàng Lalamove</h3>
                <span className="rounded-full bg-white px-2.5 py-0.5 text-xs font-semibold text-brand ring-1 ring-stone-200">
                  {deliveryLabels[detail.delivery?.status ?? 'PendingDispatch'] ?? detail.delivery?.status}
                </span>
              </div>
              {detail.deliveryAddress && (
                <p className="break-words text-muted">Địa chỉ: {detail.deliveryAddress}</p>
              )}
              {detail.deliveryNote && (
                <p className="break-words text-muted">Ghi chú: {detail.deliveryNote}</p>
              )}
              {detail.delivery?.driverName && (
                <p className="text-stone-800">
                  Tài xế: <strong>{detail.delivery.driverName}</strong>
                  {detail.delivery.driverPhone ? ` · ${detail.delivery.driverPhone}` : ''}
                  {detail.delivery.driverPlate ? ` · ${detail.delivery.driverPlate}` : ''}
                </p>
              )}
              {shareLink && (
                <div className="flex flex-wrap gap-2 pt-1">
                  <a
                    className="btn-secondary text-xs"
                    href={shareLink}
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    Theo dõi tài xế trên Lalamove
                  </a>
                </div>
              )}
            </section>
          )}
          {detail.status === 'ReadyForPickup' && detail.pickupCode && (
            <p className="break-all rounded-xl bg-emerald-50 p-3 text-sm">Mã nhận món <strong>{detail.pickupCode}</strong></p>
          )}
          {userId && detail.paymentStatus === 'RefundPending' &&
            (detail.status === 'Cancelled' || detail.status === 'Rejected') && (
              <RefundAccountForm key={`${userId}:${restaurantId}:${orderId}`} restaurantId={restaurantId} orderId={orderId} userId={userId} />
            )}
          {checkoutUrl ? (
            <a
              className="btn-primary w-full"
              href={checkoutUrl}
              target="_blank"
              rel="noopener noreferrer"
              onClick={(event) => {
                if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return
                if (saveTakeawayPaymentReturn(restaurantId, orderId, userId)) {
                  event.preventDefault()
                  window.location.assign(checkoutUrl)
                }
              }}
            >
              Thanh toán qua PayOS
            </a>
          ) : awaitingPayment && (
            <p className="text-sm text-muted">Đang chờ đường dẫn thanh toán. Trang sẽ tự cập nhật.</p>
          )}
          {canCancel && (
            <button
              type="button"
              className="w-full rounded-xl border border-rose-200 px-4 py-2.5 text-sm font-semibold text-rose-700 hover:bg-rose-50 disabled:opacity-50"
              disabled={cancellation.isPending}
              onClick={() => {
                cancellation.reset()
                setShowCancelModal(true)
              }}
            >
              {detail?.status === 'PendingConfirmation' ? 'Hủy đơn & yêu cầu hoàn tiền' : 'Hủy đơn'}
            </button>
          )}
        </>
      )}
      {showCancelModal && detail && (
        <CancelTakeawayOrderModal
          isPaid={detail.status === 'PendingConfirmation'}
          isPending={cancellation.isPending}
          error={cancellation.error}
          onClose={() => setShowCancelModal(false)}
          onConfirm={(reason) => cancellation.mutate(reason)}
        />
      )}
    </section>
  )
}
