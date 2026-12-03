import { z } from 'zod'
import { request } from '../../shared/api/http'
export const getHistory = (signal?: AbortSignal) => request('/analysis-runs', z.array(z.object({ id: z.string(), status: z.string(), createdAt: z.string(), horizonMonths: z.number().optional() })), { signal })
