import { expect, test } from '@playwright/test'

import {
  adminEmail,
  adminPassword,
  createConfirmedUser,
  randomEmail
} from './helpers/auth'

test.describe('Admin Dashboard Access', () => {
  test('Admin user can access the dashboard', async ({ page }) => {
    await page.goto('/auth/login')
    await page.fill('#email', adminEmail)
    await page.fill('#password', adminPassword)
    await page.click('button[type="submit"]')
    await expect(page).toHaveURL(/http:\/\/localhost:3100\/$/)

    await page.goto('/admin')
    await expect(page).toHaveURL(/\/admin$/)
    await expect(
      page.getByRole('heading', { name: 'Admin Dashboard' }).first()
    ).toBeVisible()

    await page.goto('/admin/users')
    await expect(page).toHaveURL(/\/admin\/users$/)
    await expect(
      page.getByRole('heading', { name: 'User Management' }).first()
    ).toBeVisible()
    await expect(page.getByRole('cell', { name: adminEmail }).first()).toBeVisible()
  })

  test('Unauthenticated user is redirected to login from the admin dashboard', async ({
    page
  }) => {
    await page.goto('/admin')
    await expect(page).toHaveURL(/\/auth\/login$/)
  })

  test('Authenticated non-admin user is redirected away from admin dashboard', async ({
    page
  }) => {
    const email = randomEmail('non-admin')
    const password = 'Mindcare.Auth.123!'

    await createConfirmedUser(email, password)

    await page.goto('/auth/login')
    await page.fill('#email', email)
    await page.fill('#password', password)
    await page.click('button[type="submit"]')
    await expect(page).toHaveURL('http://localhost:3100/')

    await page.goto('/admin')
    await expect(page).toHaveURL('http://localhost:3100/')
  })
})
