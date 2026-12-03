import { z } from 'zod'
import { request } from '../../shared/api/http'

// Preliminary contract; confirm endpoints and authentication method with backend.
export const sessionSchema = z.object({ user: z.object({ email: z.email() }), hasProfile: z.boolean() })
export type Session = z.infer<typeof sessionSchema>
export const getSession = (signal?: AbortSignal) => request('/session', sessionSchema, { signal })
export const sessionChangeKey = 'investment-dss:session-change'
function notifySessionChanged() {
  try { localStorage.setItem(sessionChangeKey, crypto.randomUUID()) } catch { /* Browser storage may be unavailable. */ }
}
async function authenticate(path: string, email: string, password: string) {
  const session = await request(path, sessionSchema, { method: 'POST', body: JSON.stringify({ email, password }) })
  notifySessionChanged()
  return session
}
export const signIn = (email: string, password: string) => authenticate('/auth/login', email, password)
export const register = (email: string, password: string) => authenticate('/auth/register', email, password)
export async function signOut() {
  await request('/auth/logout', z.unknown(), { method: 'POST' })
  notifySessionChanged()
}
export const requestDataExport = () => request('/account/export', z.object({ downloadUrl: z.string() }), { method:'POST' })
export async function deleteAccount() {
  const result = await request('/account', z.object({ status: z.enum(['DELETED', 'PENDING']) }), { method: 'DELETE' })
  if (result.status === 'DELETED') notifySessionChanged()
  return result
}
export const requestPasswordReset = (email:string) => request('/auth/password-reset',z.unknown(),{method:'POST',body:JSON.stringify({email})})
