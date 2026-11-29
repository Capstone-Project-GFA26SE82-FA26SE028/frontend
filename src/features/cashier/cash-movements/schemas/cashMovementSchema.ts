import { z } from 'zod'

export const cashMovementSchema = z.object({
  type: z.enum(['CashIn', 'CashOut']),
  amount: z
    .string()
    .regex(/^\d+$/, 'Nhập số tiền nguyên dương.')
    .transform(Number)
    .refine(
      (amount) => Number.isSafeInteger(amount) && amount > 0,
      'Nhập số tiền nguyên dương hợp lệ.',
    ),
  reason: z
    .string()
    .trim()
    .min(1, 'Vui lòng nhập lý do.')
    .max(1000, 'Lý do không quá 1.000 ký tự.')
    .refine(
      (reason) =>
        !Array.from(reason).some((character) => /\p{Cc}/u.test(character)),
      'Lý do chứa ký tự không hợp lệ.',
    ),
})
