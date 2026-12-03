import { z } from 'zod'
import { request } from '../../shared/api/http'
import { instrumentLogoSchema } from '../../shared/api/instrument-logo'

export const quoteSchema = z.object({
  ticker: z.string(), name: z.string(), logoUrl: instrumentLogoSchema, kind: z.string(), price: z.number().nullable(), currency: z.string(),
  asOf: z.string().nullable(), changePercent: z.number().nullable(), changePeriod: z.string().nullable(), source: z.string().nullable(),
  dataStatus: z.enum(['CURRENT','STALE','UNAVAILABLE']).optional(), sector: z.string().nullable().optional(), exchange: z.string().nullable().optional(), country: z.string().nullable().optional(), historyMonths: z.number().nonnegative().nullable().optional(), historicalRisk: z.string().nullable().optional(),
})
const historySchema = z.object({ points: z.array(z.object({ date: z.string(), price: z.number() })), currency: z.string(), source: z.string().nullable(), asOf: z.string().nullable(), warning: z.string().optional(), adjustment: z.enum(['adjusted','raw']).optional(), availableAdjustments: z.array(z.enum(['adjusted','raw'])).optional() })
const detailSchema = z.object({ title: z.string(), value: z.string(), context: z.string().optional() })
export const getMarket = (query: string, signal?: AbortSignal) => request(`/instruments?q=${encodeURIComponent(query)}`, z.array(quoteSchema), { signal })
export const getInstrument = (ticker: string, signal?: AbortSignal) => request(`/instruments/${encodeURIComponent(ticker)}`, quoteSchema, { signal })
export const getPriceHistory = (ticker: string, period: string, signal?: AbortSignal, adjustment = 'adjusted') => request(`/instruments/${encodeURIComponent(ticker)}/history?period=${encodeURIComponent(period)}&adjustment=${encodeURIComponent(adjustment)}`, historySchema, { signal })
export const getInstrumentDetails = (ticker: string, section: 'risk' | 'model' | 'fundamentals', signal?: AbortSignal) => request(`/instruments/${encodeURIComponent(ticker)}/${section}`, z.object({ items: z.array(detailSchema), asOf: z.string().nullable(), source: z.string().nullable(), warning: z.string().optional() }), { signal })
export const getWatchlist = (signal?: AbortSignal) => request('/watchlist', z.array(z.string()), { signal })
export const addWatchlist = (ticker: string) => request(`/watchlist/${encodeURIComponent(ticker)}`, z.unknown(), { method: 'PUT' })
export const removeWatchlist = (ticker: string) => request(`/watchlist/${encodeURIComponent(ticker)}`, z.unknown(), { method: 'DELETE' })
