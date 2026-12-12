import { z } from 'zod'
export const phoneEntrySchema = z.object({
  phone: z
    .string()
    .trim()
    .transform((v) => v.replace(/\s/g, ''))
    .pipe(
      z
        .string()
        .regex(
          /^(\d{3}|0\d{9})$/,
          'Vui lòng nhập mã bàn 3 số hoặc số điện thoại 10 số bắt đầu bằng 0.',
        ),
    ),
})
export type PhoneEntryValues = z.infer<typeof phoneEntrySchema>
