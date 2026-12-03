import { randomUUID } from 'node:crypto'
import { expect, test } from '@playwright/test'

test('регистрация изолирует сессию, а неверный пароль не открывает аккаунт', async ({ page, browser }) => {
  const email = `account-${randomUUID()}@example.test`
  await page.goto('/auth')
  await page.getByRole('button', { name: 'Создать аккаунт' }).click()
  await page.getByLabel('Электронная почта').fill(email)
  await page.getByLabel('Пароль', { exact: true }).fill('fictional-pass')
  await page.getByRole('button', { name: 'Создать аккаунт' }).last().click()
  await expect(page.getByRole('heading', { name: 'Укажите сумму и срок' })).toBeVisible()

  const other = await browser.newContext()
  try {
    const stranger = await other.newPage()
    await stranger.goto(new URL('/profile', page.url()).href)
    await expect(stranger.getByRole('heading', { name: 'Войдите в аккаунт' })).toBeVisible()
    await stranger.getByLabel('Электронная почта').fill(email)
    await stranger.getByLabel('Пароль', { exact: true }).fill('incorrect-pass')
    await stranger.getByLabel('Пароль', { exact: true }).press('Enter')
    await expect(stranger.getByRole('alert')).toHaveText(/Неверный email или пароль/)
    await expect(stranger).toHaveURL(/\/auth$/)
  } finally {
    await other.close()
  }
})

test('при незаполненном профиле прямая ссылка возвращает к первому шагу', async ({ page }) => {
  const email = `account-${randomUUID()}@example.test`
  await page.goto('/auth')
  await page.getByRole('button', { name: 'Создать аккаунт' }).click()
  await page.getByLabel('Электронная почта').fill(email)
  await page.getByLabel('Пароль', { exact: true }).fill('fictional-pass')
  await page.getByRole('button', { name: 'Создать аккаунт' }).last().click()
  await expect(page).toHaveURL(/\/profile\/setup$/)
  await page.goto('/history')
  await expect(page.getByRole('heading', { name: 'Укажите сумму и срок' })).toBeVisible()
})
