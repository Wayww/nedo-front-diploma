import { z } from 'zod'

// Branding is optional. An invalid logo must not hide the instrument or its quote.
export const instrumentLogoSchema = z.string().trim().min(1).nullish().catch(undefined)
