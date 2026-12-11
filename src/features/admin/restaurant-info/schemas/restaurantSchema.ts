import { z } from 'zod'
const time = z
  .string()
  .regex(/^([01][0-9]|2[0-3]):[0-5][0-9]$/, 'Sử dụng định dạng HH:mm.')
export const restaurantSchema = z
  .object({
    restaurantName: z
      .string()
      .trim()
      .min(1, 'Vui lòng nhập tên nhà hàng.')
      .max(255),
    address: z.string().trim().min(1, 'Vui lòng nhập địa chỉ.').max(500),
    hotline: z.string().trim().min(1, 'Vui lòng nhập số điện thoại.').max(20),
    taxCode: z.string().trim().max(50),
    timeZone: z.string().trim().min(1, 'Vui lòng nhập múi giờ.').max(100),
    latitude: z.string().trim(),
    longitude: z.string().trim(),
    openingHours: z
      .array(
        z
          .object({
            dayOfWeek: z.number().int().min(0).max(6),
            openAt: time,
            closeAt: time,
          })
          .refine((v) => v.openAt < v.closeAt, {
            path: ['closeAt'],
            message: 'Giờ đóng cửa phải sau giờ mở cửa trong cùng ngày.',
          }),
      )
      .max(7),
  })
  .superRefine((v, ctx) => {
    const days = new Set<number>()
    v.openingHours.forEach((h, i) => {
      if (days.has(h.dayOfWeek))
        ctx.addIssue({
          code: 'custom',
          path: ['openingHours', i, 'dayOfWeek'],
          message: 'Ngày này đã được chọn.',
        })
      days.add(h.dayOfWeek)
    })
    const hasLat = v.latitude.length > 0
    const hasLng = v.longitude.length > 0
    if (hasLat !== hasLng) {
      ctx.addIssue({
        code: 'custom',
        path: [hasLat ? 'longitude' : 'latitude'],
        message: 'Nhập đủ cả vĩ độ và kinh độ.',
      })
    }
    if (hasLat) {
      const lat = Number(v.latitude)
      if (!Number.isFinite(lat) || lat < -90 || lat > 90) {
        ctx.addIssue({ code: 'custom', path: ['latitude'], message: 'Vĩ độ phải từ -90 đến 90.' })
      }
    }
    if (hasLng) {
      const lng = Number(v.longitude)
      if (!Number.isFinite(lng) || lng < -180 || lng > 180) {
        ctx.addIssue({ code: 'custom', path: ['longitude'], message: 'Kinh độ phải từ -180 đến 180.' })
      }
    }
  })
export type RestaurantValues = z.infer<typeof restaurantSchema>
