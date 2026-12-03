import { expect, test } from '@playwright/test'
import { seedProfile } from './fixtures'

test('контрольные снимки онбординга и открытой панели рынка', async ({page}) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.goto('/onboarding')
  await expect(page.getByRole('button', {name:'Далее'})).toBeVisible()
  await expect(page).toHaveScreenshot('onboarding.png', {scale:'css'})
  await seedProfile(page)
  await page.goto('/market')
  await page.getByRole('button', {name:/Фильтры/}).click()
  await expect(page.getByRole('dialog')).toHaveScreenshot('filters.png', {scale:'css'})
})

test('каталог компонентов и восстановление фокуса', async ({page}) => {
  test.skip(process.env.DSS_E2E_PREVIEW === 'true', 'Каталог доступен в режиме разработки')
  for (const section of ['actions','fields','feedback','finance','foundation','navigation','layers']) {
    await page.goto('/dev/components?section='+section)
    await expect(page.getByRole('heading', {name:'Каталог компонентов'})).toBeVisible()
    await expect(page.locator('.showcase-sample').first()).toBeVisible()
    expect(await page.evaluate(()=>document.documentElement.scrollWidth <= innerWidth)).toBeTruthy()
  }
  const trigger = page.getByRole('button',{name:'Открыть диалог', exact:true})
  await trigger.click()
  await expect(page.getByRole('dialog')).toBeVisible()
  await page.keyboard.press('Escape')
  await expect(trigger).toBeFocused()
  await expect(page.locator('.showcase-panel')).toHaveScreenshot('layers.png',{scale:'css'})
})
