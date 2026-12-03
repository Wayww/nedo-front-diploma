import { z } from 'zod'
import { request } from '../../shared/api/http'

export const profileDraftSchema = z.object({
  amountKzt: z.number().int().positive(), includesReserve: z.boolean(), reserveKzt: z.number().int().nonnegative(),
  horizonMonths: z.number().int().positive(), goal: z.string().optional(), maxLossPercent: z.number().min(0).max(100),
  affectsExpenses: z.enum(['yes', 'no', 'unsure']), followHorizon: z.enum(['yes', 'no', 'unsure']),
  annualTargetPercent: z.number().finite().optional(),
}).refine(value => !value.includesReserve || value.reserveKzt < value.amountKzt, { path: ['reserveKzt'], message: 'Для анализа должна остаться сумма больше нуля.' })
export type ProfileDraft = z.infer<typeof profileDraftSchema>
export const saveProfile = (profile: ProfileDraft, idempotencyKey: string) => request('/profiles', z.object({ id: z.string().min(1) }), { method: 'POST', headers: { 'Idempotency-Key': idempotencyKey }, body: JSON.stringify(profile) })
export const getCurrentProfile = (signal?: AbortSignal) => request('/profiles/current', z.object({ id: z.string().min(1), input: profileDraftSchema }), { signal })
