import { expect, test } from '@playwright/test'
import { api, seedPortfolio, seedProfile } from './fixtures'

test('позиции сохраняют фильтр, а неполные оценки и стресс-метрики остаются различимы', async ({ page }) => {
  const { portfolioId } = await seedPortfolio(page)
  let refreshed = false
  await page.route(`**/api/portfolios/${portfolioId}`, async route => {
    const response = await route.fetch()
    const data = await response.json()
    await route.fulfill({ response, json: {
      ...data,
      dataStatus: refreshed ? 'CURRENT' : 'STALE',
      risk: [{ label: 'Тестовая CVaR', value: '−8%', context: '12 месяцев · 95%' }],
      stressScenarios: [{ label: 'Тестовый сценарий FX', value: '−5%' }],
      attribution: [{ label: 'USD/KZT', value: 'Нет данных', context: 'Оценка неполная' }],
    } })
  })
  await page.goto(`/portfolios/${portfolioId}`)
  await expect(page.getByRole('status').filter({ hasText: 'Оценка устарела' })).toBeVisible()
  const chart = page.locator('figure').filter({ hasText: 'Оценка виртуального портфеля' })
  await expect(chart.getByRole('status')).toContainText(/505\s*000/)
  await chart.locator('canvas').click({ position: { x: 8, y: 10 } })
  await expect(chart.getByRole('status')).toContainText(/500\s*000/)
  await chart.getByText('Значения графика', { exact: true }).click()
  await expect(chart.getByRole('row')).toHaveCount(3)
  const period = page.waitForRequest(request => request.url().includes('/valuations?period=3m'))
  await page.getByRole('button', { name: '3 мес', exact: true }).click()
  await period
  await expect(page.getByRole('button', { name: '3 мес', exact: true })).toHaveAttribute('aria-pressed', 'true')
  await page.getByRole('button', { name: 'Позиции', exact: true }).click()
  const holdings = page.getByRole('link', { name: /^(BND|VOO)/ })
  await expect(holdings.first()).toContainText('VOO')
  await page.getByLabel('Сортировка').selectOption('name')
  await expect(holdings.first()).toContainText('BND')
  const search = page.getByRole('searchbox', { name: 'Найти позицию' })
  await search.fill('BND')
  await expect(holdings).toHaveCount(1)
  await page.reload()
  await expect(search).toHaveValue('BND')
  await holdings.first().click()
  await page.getByRole('link', { name: 'Назад', exact: true }).click()
  await expect(search).toHaveValue('BND')

  await page.getByRole('button', { name: 'Риск', exact: true }).click()
  await expect(page.getByText('Тестовая CVaR')).toBeVisible()
  await page.getByText('Стресс-сценарии', { exact: true }).click()
  await expect(page.getByText('Тестовый сценарий FX')).toBeVisible()
  await page.getByRole('button', { name: 'Результат', exact: true }).click()
  await expect(page.getByText('Оценка неполная')).toBeVisible()
  refreshed = true
  await page.getByRole('button', { name: 'Обновить' }).click()
  await expect(page.getByText(/Оценка устарела/)).toHaveCount(0)
})

test('повреждённый PDF блокирует создание и восстанавливается после повтора предпросмотра', async ({ page }) => {
  const { runId } = await seedPortfolio(page)
  const prepared = await page.request.post(`${api}/report-previews`, { data: { runId, sections: ['risk'] } })
  await expect(prepared).toBeOK()
  const { id } = await prepared.json()
  await page.route(`**/api/report-previews/${id}/file`, route =>
    route.fulfill({ contentType: 'application/pdf', body: 'broken fixture' }), { times: 1 })
  await page.goto(`/reports/preview/${id}`)
  await expect(page.getByText('Предпросмотр PDF недоступен или повреждён.')).toBeVisible()
  const create = page.getByRole('button', { name: 'Создать PDF' })
  await expect(create).toBeDisabled()
  await page.getByRole('button', { name: 'Повторить загрузку PDF' }).click()
  await expect(page.locator('iframe[title="Предпросмотр PDF"]')).toBeVisible()
  await expect(create).toBeEnabled()
})

test('данные рынка меняются при выборе истории, страны, риска и ряда цены', async ({ page }) => {
  await seedProfile(page)
  await page.route('**/api/instruments?q=*', async route => {
    const response = await route.fetch()
    const instruments = await response.json()
    await route.fulfill({ response, json: instruments.reverse().map((item: { ticker: string }) => ({
      ...item,
      country: item.ticker === 'VOO' ? 'США' : 'Казахстан',
      historicalRisk: item.ticker === 'VOO' ? 'Повышенный' : 'Умеренный',
      historyMonths: item.ticker === 'VOO' ? 36 : 12,
    })) })
  })
  await page.route('**/api/instruments/VOO/history?*', async route => {
    const query = new URL(route.request().url()).searchParams
    const raw = query.get('adjustment') === 'raw'
    const latest = { date: '2026-12-01', price: raw ? 121 : 100 }
    await route.fulfill({ json: {
      points: query.get('period') === '1m' ? [latest] : [{ date: '2026-08-01', price: 94 }, latest],
      currency: 'USD', asOf: latest.date, source: 'Тестовый источник',
      availableAdjustments: ['adjusted', 'raw'],
    } })
  })
  await page.goto('/market')
  const instruments = page.getByRole('link', { name: /^(Тестовая|Пример)/ })
  await expect(instruments.first()).toHaveAccessibleName(/^Тестовая облигация/)
  await page.getByRole('button', { name: 'Порядок сервиса' }).click()
  await expect(instruments.first()).toHaveAccessibleName(/^Пример облигационного ETF/)
  await page.getByRole('button', { name: 'По названию' }).click()
  await expect(instruments.first()).toHaveAccessibleName(/^Тестовая облигация/)
  await page.getByRole('button', { name: /Фильтры/ }).click()
  const filters = page.getByRole('dialog', { name: 'Фильтры рынка' })
  await filters.getByRole('combobox', { name: 'Страна', exact: true }).selectOption('США')
  await filters.getByRole('combobox', { name: 'История', exact: true }).selectOption('36')
  await filters.getByRole('combobox', { name: 'Исторический риск', exact: true }).selectOption('Повышенный')
  await filters.getByRole('button', { name: 'Показать результаты' }).click()
  await expect(page.getByRole('link', { name: /^Пример облигационного ETF/ })).toHaveCount(0)
  await page.getByRole('link', { name: /^Пример ETF/ }).click()
  const chart = page.locator('figure').filter({ hasText: 'История цены' })
  await expect(chart.getByRole('button', { name: 'Предыдущая дата' })).toBeEnabled()
  await page.getByRole('button', { name: '1 мес', exact: true }).click()
  await expect(chart.getByRole('button', { name: 'Предыдущая дата' })).toBeDisabled()
  await page.getByRole('button', { name: 'Исходная', exact: true }).click()
  await expect(chart.getByRole('status')).toContainText('121')
  await page.reload()
  await expect(page.getByRole('button', { name: 'Исходная', exact: true })).toHaveAttribute('aria-pressed', 'true')
  await expect(chart.getByRole('status')).toContainText('121')
})

test('разворачивается полный состав и показываются факторы и наблюдаемые данные из отдельных снимков', async ({ page }) => {
  const { runId } = await seedPortfolio(page)
  let fullAllocation = true
  await page.route(`**/api/analysis-runs/${runId}`, async route => {
    const response = await route.fetch()
    const run = await response.json()
    const assets = ['VOO', 'BND', 'TESTE', 'TESTB'].map(asset => ({ asset, weightPercent: fullAllocation ? 25 : 20 }))
    await route.fulfill({ response, json: { ...run, allocation: assets, portfolioId: undefined } })
  })
  await page.route(`**/api/analysis-runs/${runId}/factors`, route => route.fulfill({ json: {
    title: 'Тестовые факторы модели', asOf: '2026-12-01', source: 'Тестовый источник',
    sections: [{ title: 'Вклад', rows: [{ label: 'Тестовый фактор', value: '−0,1', numeric: -.1 }] }],
  } }))
  await page.route(`**/api/analysis-runs/${runId}/outcome`, route => route.fulfill({ json: {
    title: 'Прогноз и фактический результат', asOf: '2026-12-01', source: 'Тестовый источник', status: 'EVALUATED',
    comparison: { period: '12 мес.', forecast: { lowerPercent: -5, upperPercent: 8 },
      observed: { valuationKzt: 512345, returnPercent: 2.5, asOf: '2026-12-01' }, method: 'Тестовый метод сравнения' },
    sections: [],
  } }))
  await page.goto(`/analysis/${runId}`)
  const last = page.getByRole('button', { name: /^TESTB/ })
  await expect(last).toHaveCount(0)
  await page.getByRole('button', { name: 'Показать все (4)' }).click()
  await expect(last).toBeVisible()
  await page.getByRole('button', { name: 'Свернуть' }).click()
  await expect(last).toHaveCount(0)
  const save = page.getByRole('button', { name: 'Сохранить виртуальный портфель' })
  await expect(save).toBeEnabled()
  fullAllocation = false
  await page.reload()
  await expect(page.getByText('Состав неполный', { exact: false })).toBeVisible()
  await expect(save).toBeDisabled()
  await page.getByRole('link', { name: /Почему такой состав/ }).click()
  await page.getByRole('link', { name: /Факторы модели/ }).click()
  await expect(page.getByRole('button', { name: 'График' })).toHaveAttribute('aria-pressed', 'true')
  await page.getByRole('button', { name: 'Таблица' }).click()
  await expect(page.getByRole('row').filter({ hasText: 'Тестовый фактор' })).toContainText('−0,1')
  await page.getByRole('button', { name: 'График' }).click()
  await expect(page.getByRole('table')).toHaveCount(0)
  await page.goto(`/history/${runId}`)
  await page.getByRole('link', { name: /Прогноз и фактический результат/ }).click()
  await expect(page.getByText('Исходный прогнозный диапазон')).toBeVisible()
  await expect(page.getByText(/512\s*345\s*₸/)).toBeVisible()
  await page.getByText('Метод сравнения', { exact: true }).click()
  await expect(page.getByText('Тестовый метод сравнения', { exact: true })).toBeVisible()
})
