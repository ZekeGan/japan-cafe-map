import { createHash, randomUUID } from 'node:crypto'
import type { Page } from '@playwright/test'
import { collection, expect, PASSWORD, test } from './app'

const fill = async (page: Page, values: Record<string, string>) => {
  for (const [name, value] of Object.entries(values)) {
    await page.locator(`input[name="${name}"]`).fill(value)
  }
  await page.getByRole('button', { name: 'Submit' }).click()
}

test('F-05/F-06 註冊、登入、查看個人資料、登出', async ({ page }) => {
  const email = `${randomUUID()}@example.com`
  await page.goto('/register')
  await fill(page, {
    email: email.toUpperCase(),
    password: PASSWORD,
    confirmPassword: PASSWORD,
  })
  await expect(page).toHaveURL('/login')
  await expect(page.getByText('Registration successful!')).toBeVisible()

  await fill(page, { email, password: PASSWORD })
  await expect(page).toHaveURL('/map')
  await page.getByRole('link', { name: 'Profile' }).click()
  await expect(page.getByText(email)).toBeVisible()

  await page.getByRole('button').last().click()
  await expect(page).toHaveURL('/login')
  await page.goto('/profile')
  await expect(page).toHaveURL('/login')
})

test('F-05 帳號不存在與密碼錯誤顯示相同訊息', async ({ app, page }) => {
  const { email } = await app.addUser()
  for (const address of [email, 'nobody@example.com']) {
    await page.goto('/login')
    await fill(page, { email: address, password: 'Wrong123' })
    await expect(page.getByRole('alert').first()).toContainText(
      'Invalid email or password'
    )
  }
})

test('F-05 未登入不能開啟會員頁', async ({ page }) => {
  for (const path of ['/favorite', '/profile']) {
    await page.goto(path)
    await expect(page).toHaveURL('/login')
  }
})

test('F-05 資料庫故障時顯示服務異常，不會變成登出', async ({ app, page }) => {
  await app.signIn()
  await app.breakApi('**/api/auth/me')
  await page.goto('/profile')
  await expect(
    page.getByText('Service is temporarily unavailable')
  ).toBeVisible()
  await expect(page).toHaveURL('/profile')
})

test('F-06 欄位錯誤顯示在對應欄位，密碼不以明文顯示', async ({ page }) => {
  let sent = false
  page.on('request', request => {
    if (request.url().includes('/api/auth/register')) sent = true
  })
  await page.goto('/register')
  await fill(page, { email: 'bad', password: 'weak', confirmPassword: 'other' })
  await expect(page.locator('#email-error')).toHaveText(/valid email/)
  await expect(page.locator('#password-error')).toHaveText(/follow the rules/)
  await expect(page.locator('#confirmPassword-error')).toHaveText(/not match/)
  await expect(page.locator('input[type=password]')).toHaveCount(2)
  expect(sent).toBe(false)
})

test('F-06 重複 email 有清楚說明', async ({ app, page }) => {
  const { email } = await app.addUser()
  await page.goto('/register')
  await fill(page, { email, password: PASSWORD, confirmPassword: PASSWORD })
  await expect(page.locator('#email-error')).toHaveText(/already registered/)
})

test('F-07 忘記密碼：成功與失敗都有明確訊息', async ({ page }) => {
  const url = '**/api/auth/forgot-password'
  await page.route(url, route => route.fulfill({ json: { ok: true } }))
  await page.goto('/forgot-password')
  await fill(page, { email: 'someone@example.com' })
  const message = page.locator('form [role=alert]')
  await expect(message).toBeVisible()
  const success = await message.textContent()

  await page.unroute(url)
  await fill(page, { email: `${randomUUID()}@example.com` })
  await expect(message).toBeVisible()
  await expect(message).not.toHaveText(success!)
})

test('F-07 重設連結：設定新密碼後可登入，且只能用一次', async ({
  app,
  page,
}) => {
  const token = randomUUID()
  const { email } = await app.addUser({
    resetPasswordToken: createHash('sha256').update(token).digest('hex'),
    resetPasswordExpires: new Date(Date.now() + 60_000),
  })
  const password = 'Changed123'
  const values = { password, confirmPassword: password }

  await page.goto(`/reset-password/${token}`)
  await expect(page.locator('input[type=password]')).toHaveCount(2)
  await fill(page, values)
  await expect(page).toHaveURL('/login')
  await fill(page, { email, password })
  await expect(page).toHaveURL('/map')

  await page.goto(`/reset-password/${token}`)
  await fill(page, values)
  await expect(page.locator('form [role=alert]')).toBeVisible()
  const user = await collection('User').findOne({ email })
  expect(user!.resetPasswordToken).toBeNull()
})
