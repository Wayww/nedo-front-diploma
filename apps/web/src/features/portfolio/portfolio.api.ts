import { z } from 'zod'
import { request } from '../../shared/api/http'
import { instrumentLogoSchema } from '../../shared/api/instrument-logo'
const metric = z.object({ label: z.string(), value: z.string(), context: z.string().optional() })
const portfolio = z.object({ id: z.string(), name: z.string(), valuationKzt: z.number().nullable(), initialKzt: z.number().nonnegative().nullable().optional(), asOf: z.string().nullable(), changePercent: z.number().nullable(), period: z.string().nullable(), dataStatus:z.enum(['CURRENT','STALE','UNAVAILABLE']).optional() })
export const getPortfolios = (signal?: AbortSignal) => request('/portfolios', z.array(portfolio), { signal })
export const getPortfolio = (id: string, signal?: AbortSignal) => request(`/portfolios/${encodeURIComponent(id)}`, portfolio.extend({ holdings: z.array(z.object({ ticker: z.string(), logoUrl: instrumentLogoSchema, weightPercent: z.number().nullable(), name: z.string().optional(), valueKzt: z.number().nullable().optional(), quantity: z.number().nonnegative().nullable().optional(), price: z.number().nonnegative().nullable().optional(), currency: z.string().optional(), priceAsOf: z.string().optional(), changePercent: z.number().nullable().optional(), changePeriod: z.string().optional(), quoteWarning: z.string().optional() })), risk: z.array(metric).optional(), diversification: z.array(metric).optional(), attribution: z.array(metric).optional(), warning: z.string().optional(), versionId: z.string().optional(), stressScenarios: z.array(metric).optional() }), { signal })
export const createPortfolio = (analysisId: string, idempotencyKey: string) => request('/portfolios', z.object({ id: z.string().min(1) }), { method: 'POST', headers: { 'Idempotency-Key': idempotencyKey }, body: JSON.stringify({ analysisId }) })
export const renamePortfolio = (id: string, name: string) => request(`/portfolios/${encodeURIComponent(id)}`, z.unknown(), { method: 'PATCH', body: JSON.stringify({ name }) })
export const archivePortfolio = (id: string) => request(`/portfolios/${encodeURIComponent(id)}/archive`, z.unknown(), { method: 'POST' })
const optimization = z.object({ id: z.string(), status: z.enum(['QUEUED','RUNNING','READY','INFEASIBLE','INSUFFICIENT_DATA','FAILED']), reason: z.string().optional(), warnings: z.array(z.string()).optional(), comparison: z.array(z.object({ label: z.string(), before: z.string(), proposed: z.string() })).optional(), changes: z.array(z.object({ ticker:z.string(), logoUrl:instrumentLogoSchema, before:z.number(), proposed:z.number() })).optional(), summary: z.string().optional(), canSave: z.boolean().optional() })
export const createOptimization = (id:string, versionId:string, goal:string, key:string, maxTurnoverPercent?:number) => request(`/portfolios/${encodeURIComponent(id)}/optimizations`, optimization, {method:'POST',headers:{'Idempotency-Key':key},body:JSON.stringify({versionId,goal,maxTurnoverPercent})})
export const getOptimization = (id:string, runId:string, signal?:AbortSignal) => request(`/portfolios/${encodeURIComponent(id)}/optimizations/${encodeURIComponent(runId)}`,optimization,{signal})
export const saveOptimization = (id:string, runId:string, key:string) => request(`/portfolios/${encodeURIComponent(id)}/optimizations/${encodeURIComponent(runId)}/save`,z.object({id:z.string()}),{method:'POST',headers:{'Idempotency-Key':key}})
export const getPortfolioHistory=(id:string,signal?:AbortSignal)=>request(`/portfolios/${encodeURIComponent(id)}/history`,z.array(z.object({id:z.string(),date:z.string(),title:z.string(),description:z.string(),analysisId:z.string().optional(),versionId:z.string().optional()})),{signal})
const observation = z.object({
  status: z.enum(['NOT_STARTED', 'PENDING', 'ACTIVE', 'COMPLETE', 'UNAVAILABLE']),
  asOf: z.string().nullable(),
  startKzt: z.number().nullable(),
  currentKzt: z.number().nullable(),
  horizonMonths: z.number().positive().nullable(),
  startedAt: z.string().nullable(),
  note: z.string().optional(),
  analysisId: z.string().optional(),
  canStart: z.boolean().optional(),
  canComplete: z.boolean().optional(),
})
export const getObservation = (id: string, signal?: AbortSignal) => request(`/portfolios/${encodeURIComponent(id)}/observation`, observation, { signal })
export const getValuations = (id:string,period:string,signal?:AbortSignal) => request(`/portfolios/${encodeURIComponent(id)}/valuations?period=${encodeURIComponent(period)}`,z.object({points:z.array(z.object({date:z.string(),valueKzt:z.number().nonnegative()})),asOf:z.string().nullable(),source:z.string().nullable(),warning:z.string().optional()}),{signal})

export const getPortfolioVersion=(id:string,versionId:string,signal?:AbortSignal)=>request(`/portfolios/${encodeURIComponent(id)}/versions/${encodeURIComponent(versionId)}`,z.object({id:z.string(),createdAt:z.string(),name:z.string(),holdings:z.array(z.object({ticker:z.string(),logoUrl:instrumentLogoSchema,weightPercent:z.number().nullable()})),asOf:z.string().nullable().optional()}),{signal})

export const changeObservation = (id: string, action: 'start' | 'complete', key: string) => request(
  `/portfolios/${encodeURIComponent(id)}/observation/${action}`,
  observation,
  { method: 'POST', headers: { 'Idempotency-Key': key } },
)
