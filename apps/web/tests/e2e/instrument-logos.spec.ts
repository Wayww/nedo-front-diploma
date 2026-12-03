import { seedProfile } from './fixtures'
import { expect, test } from '@playwright/test'

test('рынок и карточка инструмента показывают логотипы из API с запасным тикером', async ({ page }) => {
  await seedProfile(page)
  await page.route('**/fixtures/logos/equity-sample.png', route => route.abort())
  await page.goto('/market')

  const etf = page.getByRole('link', { name: /^Пример ETF/ })
  const bond = page.getByRole('link', { name: /^Тестовая облигация/ })
  const noLogo = page.getByRole('link', { name: /^Пример облигационного ETF/ })
  const broken = page.getByRole('link', { name: /^Тестовая акция/ })
  await expect(etf.locator('img[data-loaded="true"]')).toHaveAttribute('src', /\/api\/fixtures\/logos\/index-sample\.png$/)
  await expect(bond.locator('img[data-loaded="true"]')).toHaveAttribute('src', /\/api\/fixtures\/logos\/bond-sample\.png$/)
  await expect(noLogo.locator('.instrument-avatar')).toHaveText('BND')
  await expect(broken.locator('.instrument-avatar')).toHaveText('TESTE')
  await expect(broken.locator('img')).toHaveCount(0)

  await bond.click()
  await expect(page.getByRole('heading', { name: 'Тестовая облигация' })).toBeVisible()
  await expect(page.locator('.instrument-avatar img[data-loaded="true"]')).toHaveAttribute('src', /\/bond-sample\.png$/)
})
