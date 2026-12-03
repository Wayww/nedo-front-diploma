import { z } from 'zod'

const positiveNumber = z.number({ error: 'Введите число' })
  .positive('Значение должно быть больше нуля')

export const capitalSchema = z.object({
  amountKzt: positiveNumber.int('Введите целую сумму в тенге'),
  horizonMonths: positiveNumber.int('Введите целое число месяцев'),
})

export const riskSchema = z.object({
  maxLossPercent: z.number({ error: 'Введите число' })
    .min(0, 'Введите процент от 0')
    .max(100, 'Введите процент до 100 включительно'),
})

export type CapitalInput = z.infer<typeof capitalSchema>
export type RiskInput = z.infer<typeof riskSchema>
