import { expect, test } from '@playwright/test'
import { api, seedProfile } from './fixtures'

test('ошибки запуска анализа сохраняют ввод и допускают повтор с тем же ключом', async ({ page }) => {
  await seedProfile(page)
  await page.goto('/analysis/new')
  const amount = page.getByRole('spinbutton', { name: 'Сумма инвестиций, ₸' })
  await amount.fill('412345')
  const submit = page.getByRole('button', { name: 'Запустить анализ' })
  const cases = [
    [400, 'Проверьте параметры'],
    [403, 'нет доступа'],
    [404, 'данные не найдены'],
    [422, 'не прошли проверку'],
    [429, 'Слишком много запросов'],
    [500, 'ошибку (500)'],
    [204, 'Формат ответа'],
    ['partial', 'Формат ответа'],
    ['network', 'Проверьте соединение'],
  ] as const
  const keys: string[] = []
  for (const [status, message] of cases) {
    await test.step(String(status), async () => {
      await page.route('**/api/analysis-runs', async route => {
        keys.push(route.request().headers()['idempotency-key'])
        if (status === 'network') return route.abort('failed')
        if (status === 'partial') return route.fulfill({ json: { status: 'READY' } })
        if (status === 204) return route.fulfill({ status })
        await route.fulfill({ status, json: { requestId: `qa-${status}` } })
      }, { times: 1 })
      await submit.click()
      await expect(page.getByRole('alert')).toContainText(message)
      if (typeof status === 'number' && status !== 204) await expect(page.getByRole('alert')).toContainText(`qa-${status}`)
      await expect(amount).toHaveValue('412345')
      await expect(submit).toBeEnabled()
    })
  }
  expect(keys).toHaveLength(cases.length)
  expect(keys[0]).toBeTruthy()
  expect(new Set(keys).size).toBe(1)

  await submit.click()
  await expect(page.getByRole('heading', { name: 'Ваш инвестиционный сценарий' })).toBeVisible({ timeout: 12_000 })
  await expect(page.getByText(/412\s*345\s*₸/).first()).toBeVisible()
})

test('401 при действии с истёкшей сессией ведёт на вход', async ({ page }) => {
  const { email, password } = await seedProfile(page)
  await page.goto('/analysis/new')
  const submit = page.getByRole('button', { name: 'Запустить анализ' })
  await expect(submit).toBeEnabled()
  await expect(await page.request.post(`${api}/auth/logout`)).toBeOK()
  const unauthorized = page.waitForResponse(res => res.url().endsWith('/api/analysis-runs') && res.status() === 401)
  await submit.click()
  await unauthorized
  await expect(page.getByRole('heading', { name: 'Войдите в аккаунт' })).toBeVisible()
  await page.getByLabel('Электронная почта').fill(email)
  await page.getByLabel('Пароль', { exact: true }).fill(password)
  await page.getByRole('button', { name: 'Войти', exact: true }).click()
  await expect(page).toHaveURL(/\/analysis\/new$/)
})

test('таймаут и офлайн дают обратную связь, расчёт запускается вручную после восстановления сети', async ({ page, context }) => {
  await seedProfile(page)
  await page.goto('/analysis/new')
  const submit = page.getByRole('button', { name: 'Запустить анализ' })
  await expect(submit).toBeEnabled()
  await page.evaluate(() => {
    const timeout = AbortSignal.timeout.bind(AbortSignal)
    AbortSignal.timeout = ms => {
      AbortSignal.timeout = timeout
      return timeout(ms === 15_000 ? 250 : ms)
    }
  })
  const pending = Promise.withResolvers()
  await page.route('**/api/analysis-runs', async route => {
    await pending.promise
    await route.abort()
  }, { times: 1 })
  try {
    await submit.click()
    await expect(page.getByRole('alert')).toContainText('Сервис не ответил вовремя.')
  } finally {
    pending.resolve()
  }
  let attempts = 0
  page.on('request', req => {
    if (req.url().endsWith('/api/analysis-runs') && req.method() === 'POST') attempts++
  })
  await context.setOffline(true)
  await expect(page.getByText('Нет подключения к сети.', { exact: false })).toBeVisible()
  await submit.click()
  await expect(page.getByRole('alert')).toContainText('Проверьте соединение')
  await context.setOffline(false)
  await expect(page.getByText('Нет подключения к сети.', { exact: false })).toHaveCount(0)
  const runsBefore = await page.request.get(`${api}/analysis-runs`)
  expect(await runsBefore.json()).toEqual([])
  expect(attempts).toBe(1)
  await submit.click()
  await expect(page.getByRole('heading', { name: 'Ваш инвестиционный сценарий' })).toBeVisible({ timeout: 12_000 })
  expect(attempts).toBe(2)
})

test('медленный ответ не дублирует запуск и не возвращает на покинутый экран', async ({ page }) => {
  await seedProfile(page)
  await page.goto('/home')
  await page.getByRole('link', { name: 'Провести анализ' }).click()
  const hold = Promise.withResolvers()
  const received = Promise.withResolvers()
  let starts = 0
  await page.route('**/api/analysis-runs', async route => {
    if (route.request().method() !== 'POST') return route.continue()
    starts++
    received.resolve()
    await hold.promise
    await route.continue()
  })
  const submit = page.getByRole('button', { name: 'Запустить анализ' })
  const post = page.waitForResponse(res => res.url().endsWith('/api/analysis-runs') && res.request().method() === 'POST')
  try {
    await submit.evaluate(button => { button.click(); button.click() })
    await received.promise
    await expect(page.getByRole('button', { name: 'Запускаем…' })).toBeDisabled()
    await page.goBack()
    await expect(page.getByRole('heading', { name: 'Главная' })).toBeVisible()
  } finally {
    hold.resolve()
  }
  expect((await post).ok()).toBe(true)
  await expect(page.getByRole('link', { name: /Проверить ход анализа/ })).toBeVisible()
  await expect(page).toHaveURL(/\/home$/)
  expect(starts).toBe(1)
})

test('форма анализа отклоняет некорректные числа и завершает сценарий с нулевым лимитом без портфеля', async ({ page, context }) => {
  await seedProfile(page, { maxLossPercent: 0 })
  await page.goto('/analysis/new')
  const amount = page.getByRole('spinbutton', { name: 'Сумма инвестиций, ₸' })
  const months = page.getByRole('spinbutton', { name: 'Горизонт, месяцев' })
  for (const invalid of ['', '0', '-100', '123.5', '9007199254740992']) {
    await amount.fill(invalid)
    await amount.press('Enter')
    await expect(amount).toHaveAttribute('aria-invalid', 'true')
    await expect(page.getByRole('alert')).toContainText('Введите целую сумму больше нуля.')
  }
  await amount.fill('1')
  await months.fill('0')
  await months.press('Enter')
  await expect(months).toHaveAttribute('aria-invalid', 'true')
  await months.fill('1')
  await page.getByRole('radio', { name: 'Текущий виртуальный портфель' }).check()
  await expect(page.getByRole('button', { name: 'Запустить анализ' })).toBeDisabled()
  await page.getByRole('radio', { name: 'Выбранные инструменты' }).check()
  const tickers = page.getByRole('textbox', { name: 'Тикеры через запятую' })
  await context.grantPermissions(['clipboard-read', 'clipboard-write'])
  await page.evaluate(() => navigator.clipboard.writeText('voo; VOO'))
  await tickers.press('ControlOrMeta+V')
  await expect(tickers).toHaveValue('voo; VOO')
  const request = page.waitForRequest(req => req.url().endsWith('/api/analysis-runs') && req.method() === 'POST')
  await tickers.press('Enter')
  expect((await request).postDataJSON()).toMatchObject({ amountKzt: 1, horizonMonths: 1, maxLossPercent: 0, tickers: ['VOO'] })
  await expect(page.getByRole('heading', { name: 'Подходящий портфель не найден' })).toBeVisible({ timeout: 12_000 })
  await expect(page.getByRole('button', { name: 'Сохранить виртуальный портфель' })).toHaveCount(0)
})

test('отмена расчёта записывает итоговый статус и скрывает сохранение портфеля', async ({ page }) => {
  await seedProfile(page)
  await page.goto('/analysis/new')
  await page.getByRole('button', { name: 'Запустить анализ' }).click()
  await expect(page.getByRole('heading', { name: 'Анализируем варианты портфеля' })).toBeVisible()
  await page.getByRole('button', { name: 'Отменить анализ' }).click()
  const dialog = page.getByRole('dialog')
  await expect(dialog).toBeVisible()
  const cancel = dialog.getByRole('button', { name: 'Да, отменить анализ' })
  await cancel.click()
  await expect(page.getByRole('heading', { name: 'Анализ отменён' })).toBeVisible()
  await page.reload()
  await expect(page.getByRole('heading', { name: 'Анализ отменён' })).toBeVisible()
  await expect(page.getByRole('button', { name: 'Сохранить виртуальный портфель' })).toHaveCount(0)
  await page.goto('/history')
  await expect(page.getByRole('link', { name: /Отменён.*Открыть снимок/ })).toBeVisible()
})
