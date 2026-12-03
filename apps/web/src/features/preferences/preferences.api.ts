import { z } from 'zod'
import { request } from '../../shared/api/http'

// Preliminary contract: the service decides which notification categories are available.
const category = z.object({ id: z.string().min(1), title: z.string(), description: z.string(), enabled: z.boolean(), available: z.boolean() })
const settings = z.object({ categories: z.array(category), notice: z.string().optional() })
export type NotificationSettings = z.infer<typeof settings>
export const getNotificationSettings = (signal?: AbortSignal) => request('/notification-settings', settings, { signal })
export const updateNotificationSettings = (categories: { id: string; enabled: boolean }[]) => request('/notification-settings', settings, { method: 'PUT', body: JSON.stringify({ categories }) })
