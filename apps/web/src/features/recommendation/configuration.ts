import { z } from 'zod'

const positiveInteger = (message: string) => z.string().refine(value => Number.isSafeInteger(Number(value)) && Number(value) > 0, message)
export const parseTickers = (value: string) => [...new Set(value.split(/[\s,;]+/).filter(Boolean).map(ticker => ticker.toUpperCase()))]

const draftFields = z.object({
  amount: z.string(),
  months: z.string(),
  target: z.string(),
  source: z.enum(['new', 'current', 'selected']),
  portfolioId: z.string(),
  tickers: z.string(),
})
export type ConfigurationDraft = z.infer<typeof draftFields>
export const getConfigurationDraft = (value: unknown) => draftFields.safeParse(value).data

export const configurationSchema = draftFields.extend({
  amount: positiveInteger('Введите целую сумму больше нуля.'),
  months: positiveInteger('Введите целое число месяцев больше нуля.'),
  target: z.string().refine(value => value.trim() === '' || Number.isFinite(Number(value)), 'Введите число или оставьте поле пустым.'),
}).superRefine((value, context) => {
  if (value.source === 'current' && !value.portfolioId) {
    context.addIssue({ code: 'custom', path: ['portfolioId'], message: 'Выберите виртуальный портфель.' })
  }
  if (value.source === 'selected' && !parseTickers(value.tickers).length) {
    context.addIssue({ code: 'custom', path: ['tickers'], message: 'Укажите хотя бы один тикер.' })
  }
})
