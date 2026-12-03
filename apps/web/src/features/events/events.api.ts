import { z } from 'zod'
import { request } from '../../shared/api/http'
export const getEvents=(signal?:AbortSignal)=>request('/alerts',z.array(z.object({id:z.string(),title:z.string(),text:z.string(),createdAt:z.string(),read:z.boolean(),actionPath:z.string().optional()})),{signal})
export const acknowledgeEvent=(id:string)=>request(`/alerts/${encodeURIComponent(id)}/acknowledge`,z.unknown(),{method:'POST'})
