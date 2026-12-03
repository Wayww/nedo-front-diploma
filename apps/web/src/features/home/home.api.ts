import { z } from 'zod'
import { request } from '../../shared/api/http'
const card = z.object({ id:z.string(), title:z.string(), value:z.string().optional(), text:z.string(), actionLabel:z.string().optional(), actionPath:z.string().optional() })
export const getDailyBrief = (signal?:AbortSignal) => request('/daily-brief', z.object({ eligible:z.boolean(), asOf:z.string().nullable(), period:z.string().nullable(), cards:z.array(card) }),{signal})
export const getHomeSummary = (signal?:AbortSignal) => request('/home', z.object({ portfolio:z.object({ id:z.string(), name:z.string(), valueKzt:z.number().nullable(), asOf:z.string().nullable(), changePercent:z.number().nullable(), period:z.string().nullable() }).nullable(), decision:z.object({ runId:z.string(), status:z.string(), summary:z.string().nullable(), asOf:z.string().nullable() }).nullable(), risk:z.string().nullable().optional() }),{signal})
