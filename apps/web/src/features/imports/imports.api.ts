import { z } from 'zod'
import { request } from '../../shared/api/http'
import { instrumentLogoSchema } from '../../shared/api/instrument-logo'
const importDraft=z.object({id:z.string(),rows:z.array(z.object({id:z.string(),ticker:z.string(),logoUrl:instrumentLogoSchema,quantity:z.number().nullable(),status:z.enum(['OK','INVALID','UNKNOWN']),message:z.string().optional()})),asOf:z.string().nullable(),warning:z.string().optional()})
export const uploadImport=(file:File)=>{const form=new FormData();form.set('file',file);return request('/imports',importDraft,{method:'POST',body:form})}
export const updateImportRow=(id:string,rowId:string,ticker:string)=>request(`/imports/${encodeURIComponent(id)}/rows/${encodeURIComponent(rowId)}`,importDraft,{method:'PATCH',body:JSON.stringify({ticker})})
export const confirmImport=(id:string,key:string)=>request(`/imports/${encodeURIComponent(id)}/confirm`,z.object({portfolioId:z.string()}),{method:'POST',headers:{'Idempotency-Key':key}})
export const getPaperStatus=(signal?:AbortSignal)=>request('/connections/paper',z.object({status:z.enum(['UNAVAILABLE','DISCONNECTED','CONNECTED','PARTIAL','REVOKED']),asOf:z.string().nullable(),message:z.string().optional()}),{signal})
