import { randomUUID } from 'node:crypto'
import { expect, type APIRequestContext, type Page } from '@playwright/test'

export const api = `http://127.0.0.1:${process.env.DSS_E2E_API_PORT ?? '4276'}/api`

export async function seedAccount(request: APIRequestContext) {
  const email = `qa-${randomUUID()}@example.test`
  const password = 'fixture-password'
  const registration = await request.post(`${api}/auth/register`, { data: { email, password } })
  await expect(registration).toBeOK()
  return { email, password }
}

export async function seedProfile(page: Page, overrides = {}) {
  const { email, password } = await seedAccount(page.request)
  const profile = await page.request.post(`${api}/profiles`, { data: {
    amountKzt: 500000, includesReserve: false, reserveKzt: 0, horizonMonths: 12,
    maxLossPercent: 10, affectsExpenses: 'no', followHorizon: 'yes', ...overrides,
  } })
  await expect(profile).toBeOK()
  const { id: profileId } = await profile.json()
  return { email, password, profileId }
}

export async function seedPortfolio(page: Page) {
  const { profileId } = await seedProfile(page)
  const started = await page.request.post(`${api}/analysis-runs`, { data: { profileId } })
  await expect(started).toBeOK()
  const { id: runId } = await started.json()
  await expect.poll(async () => {
    const response = await page.request.get(`${api}/analysis-runs/${runId}`)
    await expect(response).toBeOK()
    return (await response.json()).status
  }).toBe('READY')
  const saved = await page.request.post(`${api}/portfolios`, { data: { analysisId: runId } })
  await expect(saved).toBeOK()
  const { id: portfolioId } = await saved.json()
  return { runId, portfolioId }
}
