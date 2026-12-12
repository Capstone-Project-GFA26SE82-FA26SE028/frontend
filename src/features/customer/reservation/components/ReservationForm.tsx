import { useEffect } from 'react'
import { useForm, useWatch } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { Link, useSearchParams } from 'react-router-dom'
import {
  reservationSchema,
  todayVietnamDate,
  type ReservationFormValues,
} from '../schemas/reservationSchema'
import { useAppSelector } from '../../../../app/hooks'
import { Icon } from '../../../../components/Icon/Icon'
import { useReservation } from '../hooks/useReservation'
import { reservationError, type CreatedReservation } from '../api/reservationApi'
import { restaurantError } from '../../restaurants/api/restaurantApi'
import {
  getTodayOpeningWindow,
  isTimeWithinOpeningWindow,
} from '../utils/reservationDisplay'

type ReservationFormProps = {
  onSuccess: (reservation: CreatedReservation) => void
}

export function ReservationForm({ onSuccess }: ReservationFormProps) {
  const [params] = useSearchParams()
  const model = useReservation()
  const sessionUser = useAppSelector((state) => state.auth.session?.user)
  const linkedRestaurant = params.get('restaurantId') || ''
  const today = todayVietnamDate()
  const {
    register,
    handleSubmit,
    control,
    getValues,
    setValue,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<ReservationFormValues>({
    resolver: zodResolver(reservationSchema),
    defaultValues: {
      name: sessionUser?.fullName?.trim() || '',
      phone: '',
      date: today,
      time: '',
      guests: 1,
      restaurantId: linkedRestaurant,
    },
    mode: 'onSubmit',
    reValidateMode: 'onChange',
  })
  const restaurantId = useWatch({ control, name: 'restaurantId' })
  const selectedRestaurant = model.restaurants.data?.items.find(
    (restaurant) => restaurant.restaurantId === restaurantId,
  )
  const hasOpeningSchedule = Array.isArray(selectedRestaurant?.openingHours)
  const openingWindow = hasOpeningSchedule
    ? getTodayOpeningWindow(selectedRestaurant?.openingHours)
    : null

  useEffect(() => {
    const profile = model.profile.data
    if (!profile) return
    if (!getValues('name').trim() && profile.fullName?.trim()) {
      setValue('name', profile.fullName.trim(), { shouldDirty: false })
    }
    if (!getValues('phone').trim() && profile.phoneNumber?.trim()) {
      setValue('phone', profile.phoneNumber.trim(), { shouldDirty: false })
    }
  }, [model.profile.data, getValues, setValue])

  return (
    <form noValidate onSubmit={handleSubmit(async (values) => {
      if (hasOpeningSchedule) {
        if (!openingWindow || !openingWindow.isBookable) {
          setError('time', {
            type: 'manual',
            message: 'Hôm nay nhà hàng không có khung giờ mở cửa nhận đặt bàn.',
          })
          return
        }
        if (!isTimeWithinOpeningWindow(values.time, openingWindow)) {
          setError('time', {
            type: 'manual',
            message: `Với lượt giữ bàn 120 phút trước giờ đóng cửa ${openingWindow.closeLabel}, vui lòng chọn giờ đến từ ${openingWindow.openLabel} đến ${openingWindow.latestStartLabel}.`,
          })
          return
        }
      }
      try {
        const result = await model.create.mutateAsync(values)
        onSuccess(result)
      } catch { /* Mutation error remains visible below. */ }
    })}>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h1 className="text-2xl font-semibold tracking-tight text-brand-dark sm:text-3xl">
          Đặt bàn
        </h1>
        <Link
          to="/my-reservations"
          className="inline-flex items-center gap-1.5 rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1.5 text-xs font-semibold text-brand transition-colors hover:bg-emerald-100"
        >
          <Icon name="calendar" size={14} />
          Đặt bàn của tôi
        </Link>
      </div>
      <p className="mt-2 text-xs leading-5 text-amber-700">
        Chỉ nhận đặt bàn trong ngày hôm nay và trước giờ đến ít nhất 30 phút (giờ Việt Nam UTC+7). Nhà hàng sẽ kiểm tra bàn trống và liên hệ xác nhận.
      </p>
      <div className="mt-6 space-y-5 lg:space-y-4">
        <div className="text-sm font-semibold">
          <label htmlFor="reservation-restaurant">Nhà hàng</label>
          <select id="reservation-restaurant" className="field mt-2" {...register('restaurantId')} disabled={model.restaurants.isPending || isSubmitting} aria-invalid={!!errors.restaurantId}>
            <option value="">Chọn nhà hàng</option>
            {model.restaurants.data?.items.map((restaurant) => (
              <option key={restaurant.restaurantId} value={restaurant.restaurantId}>{restaurant.restaurantName}</option>
            ))}
          </select>
          {errors.restaurantId && <p role="alert" className="mt-2 text-sm text-red-700">{errors.restaurantId.message}</p>}
          {model.restaurants.isPending && <p role="status">Đang tải nhà hàng…</p>}
          {model.restaurants.error && <p role="alert" className="text-red-700">{restaurantError(model.restaurants.error)} <button type="button" onClick={() => void model.restaurants.refetch()}>Thử lại</button></p>}
        </div>
        {hasOpeningSchedule && (
          <div
            className={
              openingWindow?.isBookable
                ? 'rounded-2xl border border-emerald-200 bg-emerald-50/70 px-4 py-3 text-xs leading-5 text-emerald-900'
                : 'rounded-2xl border border-amber-200 bg-amber-50 px-4 py-3 text-xs leading-5 text-amber-900'
            }
          >
            {openingWindow?.isBookable ? (
              <>
                Giờ mở cửa hôm nay: <strong>{openingWindow.openLabel} – {openingWindow.closeLabel}</strong> · Nhận đặt bàn đến <strong>{openingWindow.latestStartLabel}</strong> (lượt giữ bàn 120 phút).
              </>
            ) : (
              'Hôm nay nhà hàng chưa mở cửa nhận đặt bàn trực tuyến.'
            )}
          </div>
        )}
        <p className="text-sm text-muted">Nhà hàng sẽ sắp xếp khu vực và bàn phù hợp khi xác nhận yêu cầu.</p>
        <div className="text-sm font-semibold">
          <label htmlFor="reservation-name">Họ tên</label>
          <input
            id="reservation-name"
            {...register('name')}
            aria-invalid={!!errors.name}
            aria-describedby={
              errors.name ? 'reservation-name-error' : undefined
            }
            required
            maxLength={80}
            autoComplete="name"
            placeholder="Nhập họ và tên"
            className="field mt-2 min-h-13 bg-cream/70 font-normal focus:bg-white lg:min-h-0 lg:bg-white"
          />
          {errors.name && (
            <span
              id="reservation-name-error"
              role="alert"
              className="mt-2 block text-sm font-normal text-red-700"
            >
              {errors.name.message}
            </span>
          )}
        </div>
        <div className="text-sm font-semibold">
          <label htmlFor="reservation-phone">Số điện thoại</label>
          <input
            id="reservation-phone"
            {...register('phone')}
            aria-invalid={!!errors.phone}
            aria-describedby={
              errors.phone ? 'reservation-phone-error' : undefined
            }
            required
            type="tel"
            title="Số điện thoại gồm 10 chữ số bắt đầu bằng 0 hoặc +84 và 9 chữ số"
            autoComplete="tel"
            placeholder="090 123 4567"
            className="field mt-2 min-h-13 bg-cream/70 font-normal focus:bg-white lg:min-h-0 lg:bg-white"
          />
          {errors.phone && (
            <span
              id="reservation-phone-error"
              role="alert"
              className="mt-2 block text-sm font-normal text-red-700"
            >
              {errors.phone.message}
            </span>
          )}
        </div>
        <div className="grid grid-cols-1 gap-4 min-[400px]:grid-cols-2 lg:grid-cols-2">
          <div className="text-sm font-semibold">
            <label htmlFor="reservation-date">Ngày đến (Hôm nay)</label>
            <input
              id="reservation-date"
              required
              min={today}
              max={today}
              {...register('date')}
              aria-invalid={!!errors.date}
              aria-describedby={
                errors.date ? 'reservation-date-error' : undefined
              }
              type="date"
              className="field mt-2 min-h-13 min-w-0 bg-cream/70 font-normal focus:bg-white lg:min-h-0 lg:bg-white"
            />
            {errors.date && (
              <span
                id="reservation-date-error"
                role="alert"
                className="mt-2 block text-sm font-normal text-red-700"
              >
                {errors.date.message}
              </span>
            )}
          </div>
          <div className="text-sm font-semibold">
            <label htmlFor="reservation-time">Giờ đến</label>
            <input
              id="reservation-time"
              required
              {...register('time')}
              aria-invalid={!!errors.time}
              aria-describedby={
                errors.time ? 'reservation-time-error' : undefined
              }
              type="time"
              className="field mt-2 min-h-13 min-w-0 bg-cream/70 font-normal focus:bg-white lg:min-h-0 lg:bg-white"
            />
            {errors.time && (
              <span
                id="reservation-time-error"
                role="alert"
                className="mt-2 block text-sm font-normal text-red-700"
              >
                {errors.time.message}
              </span>
            )}
          </div>
        </div>
        <div className="text-sm font-semibold">
          <label htmlFor="reservation-guests">Số khách</label>
          <select
            id="reservation-guests"
            {...register('guests', { valueAsNumber: true })}
            aria-invalid={!!errors.guests}
            aria-describedby={
              errors.guests ? 'reservation-guests-error' : undefined
            }
            className="field mt-2 min-h-13 bg-cream/70 font-normal focus:bg-white lg:min-h-0 lg:bg-white"
          >
            {[1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12].map((n) => (
              <option key={n} value={n}>
                {n} người
              </option>
            ))}
          </select>
          {errors.guests && (
            <span
              id="reservation-guests-error"
              role="alert"
              className="mt-2 block text-sm font-normal text-red-700"
            >
              {errors.guests.message}
            </span>
          )}
        </div>
        {model.create.error && <p role="alert" className="text-sm text-red-700">{reservationError(model.create.error)}</p>}
        <button
          className="btn-primary min-h-14 w-full rounded-2xl shadow-md shadow-brand/15 lg:min-h-12 lg:shadow-none"
          type="submit"
          disabled={isSubmitting || !model.restaurants.data?.items.some((r) => r.restaurantId === restaurantId)}
          aria-busy={isSubmitting}
        >
          {isSubmitting ? 'Đang gửi yêu cầu…' : 'Gửi yêu cầu đặt bàn'} <Icon name="arrow" size={18} />
        </button>
      </div>
    </form>
  )
}
