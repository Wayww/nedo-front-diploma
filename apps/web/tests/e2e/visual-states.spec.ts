import { join } from 'node:path'
import { expect, test } from '@playwright/test'
import { seedPortfolio } from './fixtures'

test('состояния рынка, вкладки и панель портфеля', async ({page}, info) => {
  const {portfolioId} = await seedPortfolio(page)
  async function capture(name:string) {
    expect(await page.evaluate(()=>document.documentElement.scrollWidth <= document.documentElement.clientWidth)).toBeTruthy()
    if (process.env.DSS_SCREENSHOT_DIR) await page.screenshot({
      path:join(process.env.DSS_SCREENSHOT_DIR, name+'-'+info.project.name+'.png'), scale:'css', animations:'disabled',
    })
  }
  for (const section of ['holdings','risk','diversification','attribution']) {
    await page.goto('/portfolios/'+portfolioId+'?tab='+section)
    await expect(page.locator('.portfolio-tabs button[aria-pressed=true]')).toBeVisible()
    await capture('portfolio-'+section)
  }
  await page.goto('/portfolios')
  await page.getByRole('button',{name:'Переименовать'}).click()
  await expect(page.getByRole('dialog')).toBeVisible()
  await capture('portfolio-rename')
  await page.keyboard.press('Escape')
  for (const section of ['risk','model','fundamentals']) {
    await page.goto('/market/VOO?assetTab='+section)
    await expect(page.getByText('Тестовые показатели отсутствуют.')).toBeVisible()
    await capture('asset-'+section)
  }
  await page.goto('/market?q=XYZXYZ')
  await expect(page.getByText('Ничего не найдено',{exact:true})).toBeVisible()
  await capture('market-empty')
  let release!:()=>void
  const pending = new Promise<void>(resolve=>{release=resolve})
  await page.route('**/api/instruments?*',async route=>{
    await pending
    await route.fulfill({status:503,json:{}})
  })
  await page.goto('/market')
  try {
    await expect(page.getByText('Загружаем инструменты…')).toBeVisible()
    await capture('market-loading')
  } finally { release() }
  await expect(page.getByRole('alert')).toBeVisible()
  await capture('market-error')
  await page.unrouteAll({behavior:'wait'})
  await page.getByRole('button',{name:'Повторить'}).click()
  await expect(page.getByRole('link',{name:/^Пример ETF/})).toBeVisible()
  await page.getByRole('button',{name:/Фильтры/}).click()
  await page.getByLabel('Биржа').click()
  await capture('market-select')
  await page.keyboard.press('Escape')
  await expect(page.getByRole('dialog')).toBeVisible()
})
