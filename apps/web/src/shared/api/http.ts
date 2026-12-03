import { z } from 'zod'

export class ApiError extends Error {
  constructor(message: string, readonly status?: number, readonly requestId?: string) { super(message); this.name = 'ApiError' }
}

export const API_TIMEOUT_MS = 15_000
export const SESSION_UNAUTHORIZED_EVENT = 'investment-dss:session-unauthorized'

const baseUrl = import.meta.env.VITE_API_BASE_URL ?? '/api'

export async function request<T>(path: string, schema: z.ZodType<T>, options: RequestInit = {}): Promise<T> {
  const timeout = AbortSignal.timeout(API_TIMEOUT_MS)
  const signal = options.signal ? AbortSignal.any([options.signal, timeout]) : timeout
  function throwIfAborted() {
    if (options.signal?.aborted) options.signal.throwIfAborted()
    if (timeout.aborted) throw new ApiError('Сервис не ответил вовремя. Повторите попытку.')
  }

  let response: Response
  try {
    response = await fetch(`${baseUrl}${path}`, { ...options, signal, credentials: 'include', headers: { Accept: 'application/json', ...(options.body && !(options.body instanceof FormData) ? { 'Content-Type': 'application/json' } : {}), ...options.headers } })
  } catch {
    throwIfAborted()
    throw new ApiError('Не удалось подключиться к сервису. Проверьте соединение и повторите.')
  }
  if (response.status === 401 && path !== '/session' && !path.startsWith('/auth/') && !path.startsWith('/service/')) {
    window.dispatchEvent(new Event(SESSION_UNAUTHORIZED_EVENT))
  }
  const body: unknown = response.status === 204 ? null : await response.json().catch(() => {
    throwIfAborted()
    if (!response.ok) return null
    throw new ApiError('Сервис вернул некорректный ответ.', response.status)
  })
  if (!response.ok) {
    const parsed = z.object({ requestId: z.string().max(200).optional() }).safeParse(body)
    const messages: Partial<Record<number, string>> = {
      400: 'Сервис не принял запрос. Проверьте параметры.',
      401: 'Необходим вход в аккаунт.',
      403: 'У аккаунта нет доступа к этому действию.',
      404: 'Запрошенные данные не найдены.',
      409: 'Данные изменились или операция уже выполнена. Обновите экран.',
      422: 'Некоторые параметры не прошли проверку сервиса.',
      429: 'Слишком много запросов. Повторите позже.',
    }
    const message = messages[response.status] ?? `Сервис вернул ошибку (${response.status}). Попробуйте ещё раз.`
    throw new ApiError(message, response.status, parsed.success ? parsed.data.requestId : undefined)
  }
  const parsed = schema.safeParse(body)
  if (!parsed.success) throw new ApiError('Формат ответа сервиса не соответствует ожидаемому.')
  return parsed.data
}

export function resolveApiFileUrl(value: string | null | undefined) {
  if (!value) return undefined
  try {
    const api = new URL(baseUrl, window.location.origin)
    const url = new URL(value, `${api.href.replace(/\/$/, '')}/`)
    const allowedOrigin = url.origin === api.origin || url.origin === window.location.origin
    return allowedOrigin && ['http:', 'https:'].includes(url.protocol) && !url.username && !url.password ? url.href : undefined
  } catch {
    return undefined
  }
}

export function resolveApiImageUrl(value: string | null | undefined) {
  if (!value?.trim()) return undefined
  try {
    const api = new URL(baseUrl, window.location.origin)
    const url = new URL(value, `${api.href.replace(/\/$/, '')}/`)
    const localHttp = url.protocol === 'http:' && [api.origin, window.location.origin].includes(url.origin)
    if (url.username || url.password || (url.protocol !== 'https:' && !localHttp)) return undefined
    return url.href
  } catch {
    return undefined
  }
}
