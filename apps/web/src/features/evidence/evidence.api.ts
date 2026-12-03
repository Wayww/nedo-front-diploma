import { z } from 'zod'
import { request } from '../../shared/api/http'
const section = z.object({ title: z.string(), text: z.string().optional(), rows: z.array(z.object({label:z.string(), value:z.string(), context:z.string().optional(), numeric:z.number().finite().optional()})).optional() })
const outcomeStatus = z.enum(['PENDING_OUTCOME', 'EVALUATED', 'OUTCOME_UNAVAILABLE'])
const outcomeComparison = z.object({
  period: z.string(),
  forecast: z.object({ lowerPercent: z.number(), upperPercent: z.number() }).refine(range => range.lowerPercent <= range.upperPercent).optional(),
  observed: z.object({ valuationKzt: z.number().nonnegative().nullable(), returnPercent: z.number().nullable(), asOf: z.string() }).optional(),
  deviationPoints: z.number().nullable().optional(),
  fxImpactKzt: z.number().nullable().optional(),
  costsKzt: z.number().nonnegative().nullable().optional(),
  method: z.string().optional(),
})
export type OutcomeStatus = z.infer<typeof outcomeStatus>
export type OutcomeComparison = z.infer<typeof outcomeComparison>
const evidence = z.object({
  title: z.string(), asOf: z.string().nullable(), source: z.string().nullable(), warning: z.string().optional(),
  status: outcomeStatus.optional(), comparison: outcomeComparison.optional(), sections: z.array(section),
})
export const getEvidence = (id: string, view: string, signal?: AbortSignal) => request(`/analysis-runs/${encodeURIComponent(id)}/${encodeURIComponent(view)}`, evidence, { signal })
export const getMethodology = (view:string, signal?:AbortSignal) => request(`/methodology/${encodeURIComponent(view)}`,z.object({title:z.string(),asOf:z.string().nullable(),source:z.string().nullable(),warning:z.string().optional(),sections:z.array(section)}),{signal})
export const getServiceInfo = (view:string, signal?:AbortSignal) => request(`/service/${encodeURIComponent(view)}`,z.object({title:z.string(),asOf:z.string().nullable(),source:z.string().nullable(),sections:z.array(section)}),{signal})
