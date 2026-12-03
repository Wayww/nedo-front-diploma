import { join } from 'node:path'
import AxeBuilder from '@axe-core/playwright'
import { expect, test, type Page } from '@playwright/test'
import { api, seedPortfolio } from './fixtures'

async function expectNoOverflow(page: Page) {
  const viewport = await page.evaluate(() => ({
    width: document.documentElement.clientWidth,
    content: document.documentElement.scrollWidth,
  }))
  expect(viewport.content, page.url()).toBeLessThanOrEqual(viewport.width)
}

test('карта маршрутов загружает реальные экраны, снимки и состояния без ошибок в браузере', async ({ page }) => {
  test.setTimeout(60_000)
  const errors: string[] = []
  page.on('pageerror', error => errors.push(error.message))
  page.on('console', entry => {
    if (['error', 'warning'].includes(entry.type())) errors.push(entry.text())
  })
  page.on('requestfailed', request => {
    const error = request.failure()?.errorText
    if (error !== 'net::ERR_ABORTED') errors.push(`${request.method()} ${request.url()} ${error}`)
  })
  page.on('response', response => {
    if (response.status() >= 400 && new URL(response.url()).pathname.startsWith('/api/')) errors.push(`${response.status()} ${response.url()}`)
  })
  const { runId, portfolioId } = await seedPortfolio(page)
  const portfolio = await (await page.request.get(`${api}/portfolios/${portfolioId}`)).json()
  const optimization = await page.request.post(`${api}/portfolios/${portfolioId}/optimizations`, { data: { versionId: portfolio.versionId, goal: 'risk' } })
  await expect(optimization).toBeOK()
  const { id: optimizationId } = await optimization.json()
  const preview = await page.request.post(`${api}/report-previews`, { data: { runId, sections: ['risk'] } })
  await expect(preview).toBeOK()
  const { id: previewId } = await preview.json()
  const report = await page.request.post(`${api}/reports`, { data: { previewId } })
  await expect(report).toBeOK()
  const { id: reportId } = await report.json()
  const routes = [
    ['/', 'Тестовое изменение стоимости'],
    ['/onboarding', 'Инвестируйте с пониманием риска'],
    ['/auth', 'Войдите в аккаунт'],
    ['/auth/reset', 'Восстановить доступ'],
    ['/profile/terms', 'Условия использования'],
    ['/profile/privacy', 'Управление данными'],
    ['/profile/setup?edit=1', 'Укажите сумму и срок'],
    ['/profile', 'Профиль'],
    ['/profile/parameters', 'Инвестиционные параметры'],
    ['/profile/notifications', 'Уведомления'],
    ['/profile/language', 'Язык приложения'],
    ['/profile/data', 'Данные и методика'],
    ['/profile/limits', 'Ограничения сервиса'],
    ['/home', 'Главная'],
    ['/brief', 'Тестовое изменение стоимости'],
    ['/analysis/new', null],
    [`/analysis/${runId}`, 'Ваш инвестиционный сценарий'],
    [`/analysis/${runId}/alternatives`, 'Других вариантов нет'],
    ...['explanation', 'factors', 'sources', 'uncertainty', 'assumptions'].map(view =>
      [`/analysis/${runId}/details/${view}`, 'Тестовые данные снимка']),
    [`/analysis/${runId}/details/outcome`, 'Прогноз и фактический результат'],
    [`/analysis/${runId}/report`, 'Выберите разделы'],
    [`/reports/preview/${previewId}`, null],
    [`/reports/${reportId}`, 'test-scenario.pdf'],
    ...['data', 'model', 'proof'].map(view => [`/methodology/${view}`, 'Тестовые сведения']),
    ['/market', 'Рынок'],
    ['/market/VOO', 'Пример ETF'],
    ['/portfolios', 'Виртуальные портфели'],
    [`/portfolios/${portfolioId}`, 'История виртуальной стоимости'],
    [`/portfolios/${portfolioId}/versions/${portfolio.versionId}`, 'Сохранённый состав'],
    [`/portfolios/${portfolioId}/history`, 'Тестовое создание портфеля'],
    [`/portfolios/${portfolioId}/observation`, 'Наблюдение ещё не началось'],
    [`/portfolios/${portfolioId}/optimize`, 'Тестовый портфель'],
    [`/portfolios/${portfolioId}/optimize/${optimizationId}`, 'Сравнение'],
    ['/integrations/import', 'Импорт позиций'],
    ['/integrations/paper', 'Подключение пока недоступно'],
    ['/history', 'История рекомендаций'],
    [`/history/${runId}`, 'Параметры на момент расчёта'],
    ['/events', 'Тестовый срез портфеля'],
    ['/nonexistent/path', 'Страница не найдена'],
  ] as const
  let screenNumber = 0
  for (const [path, heading] of routes) {
    await test.step(path, async () => {
      await page.goto(path)
      if (heading) await expect(page.getByRole('heading', { name: heading, exact: true })).toBeVisible()
      else if (path === '/analysis/new') await expect(page.getByRole('button', { name: 'Запустить анализ' })).toBeEnabled()
      else await expect(page.locator('iframe[title="Предпросмотр PDF"]')).toBeVisible()
      if (process.env.DSS_SCREENSHOT_DIR) {
        await page.evaluate(() => document.fonts.ready)
        const name = String(++screenNumber).padStart(2, '0') + '-' + test.info().project.name + '.png'
        await page.screenshot({ path: join(process.env.DSS_SCREENSHOT_DIR, name), scale: 'css', animations: 'disabled' })
      }
      await expectNoOverflow(page)
    })
  }
  await expect(page.locator('html')).toHaveAttribute('data-mock-data', 'true')
  expect(errors).toEqual([])
})

const viewports = [
  { width: 320, height: 568 }, { width: 375, height: 667 }, { width: 390, height: 844 },
  { width: 430, height: 932 }, { width: 768, height: 1024 }, { width: 1440, height: 900 },
]
test('шесть размеров, размеры кнопок, модальное окно и выборочный аудит axe', async ({ page, isMobile }, testInfo) => {
  test.setTimeout(60_000)
  const { portfolioId } = await seedPortfolio(page)
  for (const viewport of viewports.filter(v => (v.width <= 768) === isMobile)) {
    await test.step(`${viewport.width} × ${viewport.height}`, async () => {
      await page.setViewportSize(viewport)
      await page.goto('/market')
      await expect(page.getByRole('link', { name: /^Пример ETF/ })).toBeVisible()
      await expectNoOverflow(page)
      const nav = page.getByRole('navigation', { name: 'Основная навигация' })
      const links = nav.getByRole('link')
      await expect(links).toHaveCount(5)
      await expect(nav.getByRole('link', { name: 'Рынок' })).toHaveAttribute('aria-current', 'page')
      for (const link of await links.all()) {
        const box = await link.boundingBox()
        expect(box?.height).toBeGreaterThanOrEqual(44)
        expect(box?.width).toBeGreaterThanOrEqual(44)
        expect(box!.y + box!.height).toBeLessThanOrEqual(viewport.height + 1)
        const icon = link.locator('.bottom-nav__icon')
        await expect(icon).toBeVisible()
        await expect(icon).toHaveCSS('mask-image', /url\(/)
        await expect(icon).toHaveCSS('background-color', await link.evaluate(el => getComputedStyle(el).color))
      }
      if (viewport.width === 320 || viewport.width === 1440) {
        await nav.screenshot({ path: testInfo.outputPath(`navigation-${viewport.width}.png`), scale: 'css' })
      }
      await page.getByRole('button', { name: /Фильтры/ }).click()
      const dialog = page.getByRole('dialog', { name: 'Фильтры рынка' })
      await expect(dialog).toBeVisible()
      const box = await dialog.boundingBox()
      expect(box!.width).toBeLessThanOrEqual(viewport.width)
      expect(box!.height).toBeLessThanOrEqual(viewport.height)
      const apply = dialog.getByRole('button', { name: 'Показать результаты' })
      await apply.scrollIntoViewIfNeeded()
      await expect(apply).toBeInViewport()
      await expectNoOverflow(page)
      if (viewport.width === 320 || viewport.width === 1440) {
        const { violations } = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa']).analyze()
        expect(violations.map(v => ({ id: v.id, nodes: v.nodes.map(n => n.target) }))).toEqual([])
        await page.screenshot({ path: testInfo.outputPath(`filters-${viewport.width}.png`) })
      }
      await page.keyboard.press('Escape')
      await page.goto(`/portfolios/${portfolioId}?tab=holdings`)
      await expect(page.getByRole('link', { name: /^VOO/ })).toBeVisible()
      await expectNoOverflow(page)
      await page.getByRole('button', { name: 'Диверсификация' }).click()
      await expect(page.getByRole('heading', { name: 'Диверсификация' })).toBeVisible()
      await expectNoOverflow(page)
    })
  }
})
