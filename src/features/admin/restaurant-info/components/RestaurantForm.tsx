import { RestaurantHours } from './RestaurantHours'
import { Icon } from '../../../../components/Icon/Icon'
import { useEffect, useRef, useState } from 'react'
import { Controller, useForm, useWatch } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { LocationMapPicker } from '../../../../components/LocationMapPicker/LocationMapPicker'
import {
  geocodeVietnamAddress,
  getCurrentBrowserCoordinates,
  resolveAddressSuggestion,
  reverseGeocodeCoordinates,
  type AddressSuggestion,
} from '../../../../utils/geocoding'
import { useAddressSuggestions } from '../../../../utils/useAddressSuggestions'
import {
  restaurantSchema,
  type RestaurantValues,
} from '../schemas/restaurantSchema'
import type { Restaurant } from '../types/types'
import { restaurantError } from '../api/restaurantApi'

import { Field } from '../../../../components/Field/Field'
export function RestaurantForm({
  restaurant,
  onSave,
  onCancel,
  pending,
}: {
  restaurant?: Restaurant
  onSave: (values: RestaurantValues, logoFile?: File) => Promise<unknown>
  onCancel?: () => void
  pending: boolean
}) {
  const [failed, setFailed] = useState('')
  const [geoPending, setGeoPending] = useState(false)
  const [geoMessage, setGeoMessage] = useState('')
  const [addressFocused, setAddressFocused] = useState(false)
  const [showManualCoords, setShowManualCoords] = useState(false)
  const latestLookup = useRef(0)
  const logoInput = useRef<HTMLInputElement>(null)
  const [selectedLogo, setSelectedLogo] = useState<{
    file: File
    url: string
  }>()
  useEffect(() => {
    if (selectedLogo) return () => URL.revokeObjectURL(selectedLogo.url)
  }, [selectedLogo])
  const {
    register,
    handleSubmit,
    control,
    setError,
    setValue,
    clearErrors,
    formState: { errors, isDirty, isSubmitting },
  } = useForm<RestaurantValues>({
    resolver: zodResolver(restaurantSchema),
    defaultValues: {
      restaurantName: restaurant?.restaurantName || '',
      address: restaurant?.address || '',
      hotline: restaurant?.hotline || '',
      taxCode: restaurant?.taxCode || '',
      timeZone: restaurant?.timeZone || 'Asia/Ho_Chi_Minh',
      latitude: restaurant?.latitude != null ? String(restaurant.latitude) : '',
      longitude: restaurant?.longitude != null ? String(restaurant.longitude) : '',
      openingHours:
        restaurant?.openingHours ??
        Array.from({ length: 7 }, (_, dayOfWeek) => ({
          dayOfWeek,
          openAt: '09:00',
          closeAt: '22:00',
        })),
    },
  })
  const logo = selectedLogo?.url || restaurant?.logoUrl
  const hours = useWatch({ control, name: 'openingHours' })
  const addressValue = useWatch({ control, name: 'address' })
  const latitudeValue = useWatch({ control, name: 'latitude' })
  const longitudeValue = useWatch({ control, name: 'longitude' })
  const { suggestions, searching, clearSuggestions } = useAddressSuggestions(
    addressValue ?? '',
    addressFocused,
  )

  const parsedLat = Number(latitudeValue)
  const parsedLng = Number(longitudeValue)
  const hasValidCoords =
    (latitudeValue ?? '').trim() !== '' &&
    (longitudeValue ?? '').trim() !== '' &&
    Number.isFinite(parsedLat) &&
    Number.isFinite(parsedLng)

  async function lookupCoordinates() {
    const query = addressValue?.trim()
    if (!query) {
      setGeoMessage('Vui lòng nhập địa chỉ trước khi tìm tọa độ.')
      return
    }
    const token = ++latestLookup.current
    setGeoMessage('')
    setGeoPending(true)
    try {
      const first = await geocodeVietnamAddress(query)
      if (token !== latestLookup.current) return
      if (!first) {
        setShowManualCoords(true)
        setGeoMessage('Không tìm thấy tọa độ cho địa chỉ này. Hãy chọn gợi ý cụ thể hơn hoặc chỉnh tọa độ tay.')
        return
      }
      setValue('latitude', first.latitude, { shouldDirty: true, shouldValidate: true })
      setValue('longitude', first.longitude, { shouldDirty: true, shouldValidate: true })
      if (first.isApproximate) {
        setGeoMessage('Đã định vị gần đúng theo tên đường. Hãy kéo ghim trên bản đồ tới đúng vị trí nhà hàng.')
      }
    } catch {
      if (token !== latestLookup.current) return
      setShowManualCoords(true)
      setGeoMessage('Không thể tra cứu tọa độ tự động. Vui lòng chấm trên bản đồ hoặc chỉnh tọa độ tay.')
    } finally {
      if (token === latestLookup.current) {
        setGeoPending(false)
      }
    }
  }

  async function applySuggestion(item: AddressSuggestion) {
    const token = ++latestLookup.current
    clearSuggestions()
    setAddressFocused(false)
    setGeoMessage('')
    setValue('address', item.displayName, { shouldDirty: true, shouldValidate: true })
    setGeoPending(true)
    try {
      const resolved = await resolveAddressSuggestion(item)
      if (token !== latestLookup.current) return
      if (!resolved) {
        setShowManualCoords(true)
        setGeoMessage('Chưa lấy được tọa độ cho gợi ý này. Hãy chấm trên bản đồ hoặc chỉnh tọa độ tay.')
        return
      }
      setValue('address', resolved.displayName || item.displayName, { shouldDirty: true, shouldValidate: true })
      setValue('latitude', resolved.latitude, { shouldDirty: true, shouldValidate: true })
      setValue('longitude', resolved.longitude, { shouldDirty: true, shouldValidate: true })
      if (resolved.isApproximate) {
        setGeoMessage('Đã định vị gần đúng theo tên đường. Hãy kéo ghim trên bản đồ tới đúng vị trí nhà hàng.')
      }
    } catch {
      if (token !== latestLookup.current) return
      setShowManualCoords(true)
      setGeoMessage('Không thể tra cứu tọa độ cho gợi ý này. Hãy chấm trực tiếp trên bản đồ.')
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
    setGeoMessage('')
    setValue('latitude', coords.latitude, { shouldDirty: true, shouldValidate: true })
    setValue('longitude', coords.longitude, { shouldDirty: true, shouldValidate: true })
    if (!(addressValue ?? '').trim()) {
      const resolved = await reverseGeocodeCoordinates(
        Number(coords.latitude),
        Number(coords.longitude),
      ).catch(() => null)
      if (token === latestLookup.current && resolved) {
        setValue('address', resolved, { shouldDirty: true, shouldValidate: true })
      }
    }
  }

  async function fillCurrentLocation() {
    const token = ++latestLookup.current
    clearSuggestions()
    setAddressFocused(false)
    setGeoMessage('')
    setGeoPending(true)
    try {
      const coords = await getCurrentBrowserCoordinates()
      if (token !== latestLookup.current) return
      setValue('latitude', coords.latitude, { shouldDirty: true, shouldValidate: true })
      setValue('longitude', coords.longitude, { shouldDirty: true, shouldValidate: true })
      const resolved = await reverseGeocodeCoordinates(
        Number(coords.latitude),
        Number(coords.longitude),
      ).catch(() => null)
      if (token === latestLookup.current && resolved) {
        setValue('address', resolved, { shouldDirty: true, shouldValidate: true })
      }
    } catch (cause) {
      if (token !== latestLookup.current) return
      setShowManualCoords(true)
      setGeoMessage(cause instanceof Error ? cause.message : 'Không thể truy cập vị trí hiện tại.')
    } finally {
      if (token === latestLookup.current) {
        setGeoPending(false)
      }
    }
  }
  return (
    <form
      className="p-5 sm:p-6"
      onSubmit={handleSubmit(async (values) => {
        clearErrors('root')
        try {
          await onSave(values, selectedLogo?.file)
        } catch (error) {
          setError('root', { message: restaurantError(error) })
        }
      })}
    >
      <fieldset
        disabled={pending || isSubmitting}
        className="min-w-0 space-y-6"
      >
        <div className="flex items-start gap-4 sm:gap-6">
          <div
            className="flex size-20 shrink-0 items-center justify-center overflow-hidden rounded-3xl border-2 border-dashed border-slate-300 bg-slate-50 text-slate-400 sm:size-24"
            aria-label="Xem trước logo"
          >
            {logo &&
            (selectedLogo || /^https?:\/\//i.test(logo)) &&
            logo !== failed ? (
              <img
                src={logo}
                alt="Logo nhà hàng"
                className="size-full object-cover"
                referrerPolicy="no-referrer"
                onError={() => setFailed(logo)}
              />
            ) : (
              <Icon name="store" size={30} />
            )}
          </div>
          <div className="min-w-0 flex-1">
            <Field
              label="Tên nhà hàng *"
              error={errors.restaurantName?.message}
            >
              <input
                className="min-h-11 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-base text-slate-700 outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-100 !rounded-2xl !px-4 !py-3.5"
                placeholder="Nhập tên nhà hàng"
                {...register('restaurantName')}
              />
            </Field>
            <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1">
              <button
                type="button"
                onClick={() => logoInput.current?.click()}
                className="inline-flex min-h-9 items-center gap-1.5 rounded-lg border border-emerald-200 bg-white px-3 text-xs font-semibold text-emerald-800 hover:bg-emerald-50"
              >
                <Icon name="edit" size={14} />
                {logo ? 'Đổi logo' : 'Chọn logo'}
              </button>
              {selectedLogo && (
                <button
                  type="button"
                  onClick={() => setSelectedLogo(undefined)}
                  className="min-h-9 text-xs font-medium text-rose-700"
                >
                  Bỏ ảnh đã chọn
                </button>
              )}
              <input
                ref={logoInput}
                type="file"
                hidden
                accept="image/jpeg,image/png,image/webp"
                onChange={(event) => {
                  const file = event.target.files?.[0]
                  event.target.value = ''
                  if (file)
                    setSelectedLogo({ file, url: URL.createObjectURL(file) })
                }}
              />
            </div>
            <p className="mt-1 truncate text-xs text-slate-500">
              {selectedLogo?.file.name || 'JPG, PNG hoặc WebP · Tối đa 2 MiB'}
            </p>
          </div>
        </div>
        <div className="grid gap-6 sm:grid-cols-2">
          {(
            [
              ['hotline', 'Số điện thoại *', 'Nhập số điện thoại'],
              ['taxCode', 'Mã số thuế', 'Nhập mã số thuế'],
              ['timeZone', 'Múi giờ *', 'Asia/Ho_Chi_Minh'],
            ] as const
          ).map(([key, label, placeholder]) => (
            <div
              key={key}
              className={
                key === 'hotline' || key === 'taxCode' ? '' : 'sm:col-span-2'
              }
            >
              <Field label={label} error={errors[key]?.message}>
                <input
                  className="min-h-11 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-base text-slate-700 outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-100 !rounded-2xl !px-4 !py-3.5"
                  type={key === 'hotline' ? 'tel' : 'text'}
                  placeholder={placeholder}
                  {...register(key)}
                />
              </Field>
            </div>
          ))}
          <div className="relative sm:col-span-2">
            <Field label="Địa chỉ *" error={errors.address?.message}>
              <Controller
                name="address"
                control={control}
                render={({ field: addressField }) => (
                  <input
                    className="min-h-11 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-base text-slate-700 outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-100 !rounded-2xl !px-4 !py-3.5"
                    type="text"
                    placeholder="Số nhà, đường, quận/huyện, tỉnh/thành phố"
                    name={addressField.name}
                    value={addressField.value ?? ''}
                    onChange={(event) => {
                      addressField.onChange(event)
                      setGeoMessage('')
                    }}
                    onBlur={() => {
                      addressField.onBlur()
                      setAddressFocused(false)
                      if ((addressField.value ?? '').trim().length >= 5 && !geoPending) {
                        void lookupCoordinates()
                      }
                    }}
                    onFocus={() => setAddressFocused(true)}
                  />
                )}
              />
            </Field>
            {addressFocused && (searching || suggestions.length > 0) && (
              <div className="absolute right-0 left-0 z-20 mt-1 max-h-56 overflow-y-auto rounded-xl border border-slate-200 bg-white py-1 shadow-lg">
                {searching && (
                  <p className="px-3 py-2 text-xs text-slate-500">Đang tìm địa chỉ gợi ý…</p>
                )}
                {suggestions.map((item, idx) => (
                  <button
                    key={`${item.placeId ?? ''}:${item.latitude ?? ''},${item.longitude ?? ''}:${idx}`}
                    type="button"
                    onMouseDown={(event) => {
                      event.preventDefault()
                      void applySuggestion(item)
                    }}
                    className="block w-full px-3 py-2 text-left text-xs text-slate-700 hover:bg-emerald-50"
                  >
                    {item.displayName}
                  </button>
                ))}
              </div>
            )}
          </div>
          <div className="sm:col-span-2 flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                disabled={geoPending}
                onClick={() => void fillCurrentLocation()}
                className="inline-flex min-h-10 items-center justify-center rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-40"
              >
                {geoPending ? 'Đang định vị…' : 'Dùng vị trí hiện tại'}
              </button>
              <button
                type="button"
                disabled={geoPending || !addressValue?.trim()}
                onClick={() => void lookupCoordinates()}
                className="inline-flex min-h-10 items-center justify-center rounded-xl border border-emerald-200 bg-emerald-50/70 px-3.5 py-2 text-xs font-semibold text-emerald-800 hover:bg-emerald-100 disabled:opacity-40"
              >
                {geoPending ? 'Đang tìm tọa độ…' : 'Tìm lại tọa độ từ địa chỉ'}
              </button>
            </div>
            <button
              type="button"
              onClick={() => setShowManualCoords((prev) => !prev)}
              className="text-xs font-medium text-slate-600 underline hover:text-emerald-800"
            >
              {showManualCoords ? 'Ẩn tọa độ' : 'Chỉnh tọa độ tay'}
            </button>
          </div>
          {(hasValidCoords || geoMessage) && (
            <div className="sm:col-span-2 text-xs">
              {hasValidCoords && (
                <p className="text-emerald-800">
                  Đã định vị tọa độ Lalamove ({parsedLat.toFixed(4)}, {parsedLng.toFixed(4)})
                </p>
              )}
              {geoMessage && <p className="mt-1 text-amber-800">{geoMessage}</p>}
            </div>
          )}
          <div className="sm:col-span-2">
            <LocationMapPicker
              latitude={hasValidCoords ? parsedLat : null}
              longitude={hasValidCoords ? parsedLng : null}
              disabled={pending || isSubmitting}
              onPick={(coords) => void pickMapCoordinates(coords)}
            />
          </div>
          {(showManualCoords || errors.latitude || errors.longitude) && (
            <>
              <Field label="Vĩ độ (Latitude - Lalamove)" error={errors.latitude?.message}>
                <input
                  className="min-h-11 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-base text-slate-700 outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-100 !rounded-2xl !px-4 !py-3.5"
                  type="text"
                  inputMode="decimal"
                  placeholder="Ví dụ: 21.024500"
                  {...register('latitude')}
                />
              </Field>
              <Field label="Kinh độ (Longitude - Lalamove)" error={errors.longitude?.message}>
                <input
                  className="min-h-11 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-base text-slate-700 outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-100 !rounded-2xl !px-4 !py-3.5"
                  type="text"
                  inputMode="decimal"
                  placeholder="Ví dụ: 105.854200"
                  {...register('longitude')}
                />
              </Field>
            </>
          )}
        </div>
        <RestaurantHours
          initialHours={hours}
          onChange={(value) =>
            setValue('openingHours', value, {
              shouldDirty: true,
              shouldValidate: true,
            })
          }
          error={
            errors.openingHours
              ? 'Nhập giờ mở và đóng cửa hợp lệ. Giờ đóng cửa phải sau giờ mở cửa trong cùng ngày.'
              : undefined
          }
        />
        {errors.root && (
          <p
            role="alert"
            className="rounded-xl bg-rose-50 p-3 text-sm text-rose-700"
          >
            {errors.root.message}
          </p>
        )}
        <div className="flex justify-end gap-3 border-t border-slate-100 pt-4">
          {onCancel && (
            <button
              type="button"
              className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-600 transition-colors hover:bg-slate-50 disabled:opacity-40"
              onClick={onCancel}
            >
              Hủy
            </button>
          )}
          <button
            type="submit"
            disabled={!!restaurant && !isDirty && !selectedLogo}
            className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-emerald-700 px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-emerald-800 disabled:opacity-40"
          >
            {pending
              ? 'Đang lưu…'
              : restaurant
                ? 'Lưu thay đổi'
                : 'Tạo nhà hàng'}
          </button>
        </div>
      </fieldset>
    </form>
  )
}
