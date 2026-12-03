import { z } from 'zod'
import { request } from '../../shared/api/http'
const report = z.object({ id:z.string(), status:z.enum(['QUEUED','RUNNING','READY','FAILED']), reason:z.string().optional(), generatedAt:z.string().optional(), asOf:z.string().optional(), fileName:z.string().optional(), sizeBytes:z.number().optional(), previewUrl:z.string().optional(), downloadUrl:z.string().optional() })
const preview = z.object({ id:z.string(), runId:z.string(), asOf:z.string().nullable(), previewUrl:z.string().nullable(), warning:z.string().optional() })
export type ReportSection = 'allocation'|'risk'|'scenarios'|'explanation'|'sources'
export const createReportPreview = (runId:string, sections:ReportSection[], key:string) => request('/report-previews',preview,{method:'POST',headers:{'Idempotency-Key':key},body:JSON.stringify({runId,sections})})
export const getReportPreview = (id:string, signal?:AbortSignal) => request(`/report-previews/${encodeURIComponent(id)}`,preview,{signal})
export const createReport = (previewId:string, key:string) => request('/reports',report,{method:'POST',headers:{'Idempotency-Key':key},body:JSON.stringify({previewId})})
export const getReport = (id:string, signal?:AbortSignal) => request(`/reports/${encodeURIComponent(id)}`,report,{signal})
