import { z } from 'zod'
import { request } from '../../shared/api/http'
import { instrumentLogoSchema } from '../../shared/api/instrument-logo'

// Working frontend contract; the backend team must confirm these fields.
const allocationItem = z.object({
  asset: z.string().min(1), weightPercent: z.number().finite().min(0).max(100),
  logoUrl: instrumentLogoSchema, name: z.string().optional(), kind: z.string().optional(), currency: z.string().optional(),
  riskDescription: z.string().optional(), rationale: z.string().optional(),
})
export const analysisSchema = z.object({
  id: z.string().min(1), status: z.enum(['QUEUED', 'RUNNING', 'READY', 'INFEASIBLE', 'INSUFFICIENT_DATA', 'STALE_DATA', 'MODEL_UNAVAILABLE', 'FAILED', 'CANCELLED']),
  stage: z.string().optional(), reason: z.string().optional(), reasons: z.array(z.string()).optional(), missingMetrics:z.array(z.string()).optional(), sampleSize:z.number().int().nonnegative().optional(),
  allocation: z.array(allocationItem).optional(), asOf: z.string().optional(), source: z.string().optional(),
  amountKzt: z.number().nonnegative().optional(), horizonMonths: z.number().int().positive().optional(),
  maxLossPercent: z.number().min(0).max(100).optional(), riskPercent: z.number().finite().optional(), riskPeriod: z.string().optional(), riskMethod: z.string().optional(),
  rationale: z.string().optional(), forecast: z.object({ lowerPercent: z.number(), upperPercent: z.number(), period: z.string() }).optional(),
  portfolioId: z.string().optional(),
})
export const startAnalysis = (profileId: string, idempotencyKey: string) => request('/analysis-runs', analysisSchema, { method: 'POST', headers: { 'Idempotency-Key': idempotencyKey }, body: JSON.stringify({ profileId }) })
export const getAnalysis = (id: string, signal?: AbortSignal) => request(`/analysis-runs/${encodeURIComponent(id)}`, analysisSchema, { signal })
export const startConfiguredAnalysis = (input: { profileId:string; amountKzt:number; horizonMonths:number; maxLossPercent:number; annualTargetPercent?:number; source:'new'|'current'|'selected'; portfolioId?:string; tickers?:string[] }, key:string) => request('/analysis-runs',analysisSchema,{method:'POST',headers:{'Idempotency-Key':key},body:JSON.stringify(input)})
export const cancelAnalysis = (id:string) => request(`/analysis-runs/${encodeURIComponent(id)}/cancel`, analysisSchema, { method:'POST' })
export const getAlternatives = (id:string,signal?:AbortSignal) => request(`/analysis-runs/${encodeURIComponent(id)}/alternatives`,z.object({asOf:z.string().nullable(),warning:z.string().optional(),items:z.array(z.object({id:z.string(),name:z.string(),summary:z.string(),eligible:z.boolean(),details:z.array(z.object({label:z.string(),value:z.string()}))}))}),{signal})
