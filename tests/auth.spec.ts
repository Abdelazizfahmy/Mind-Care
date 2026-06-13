import { expect, test } from '@playwright/test'

import {
  createConfirmedUser,
  createServiceClient,
  randomEmail
} from './helpers/auth'

test.describe('Auth flows', () => {
  test.describe.configure({ mode: 'serial' })

  test('User can sign up, log in, and log out', async ({ page }) => {
    const email = randomEmail('signup')
    const password = 'Mindcare.Auth.123!'
    const adminClient = createServiceClient()

    await page.goto('/auth/sign-up')
    await page.fill('#email', email)
    await page.fill('#password', password)
    await page.fill('#repeat-password', password)
    await page.click('button[type="submit"]')

    await expect(page).toHaveURL(/\/auth\/sign-up-success$/)
    await expect(
      page.getByRole('heading', { name: 'Your account is ready' }).first()
    ).toBeVisible()

    await expect
      .poll(async () => {
        const { data, error } = await adminClient
          .from('users')
          .select('role')
          .eq('email', email)
          .maybeSingle()

        if (error) {
          throw error
        }

        return data?.role ?? null
      })
      .toBe('user')

    await page.goto('/auth/login')
    await page.fill('#email', email)
    await page.fill('#password', password)
    await page.click('button[type="submit"]')

    await expect(page).toHaveURL('http://localhost:3100/')

    // Close onboarding modal if visible
    const onboardingClose = page.getByRole('button', { name: 'Close' })
    try {
      await expect(onboardingClose).toBeVisible({ timeout: 5000 })
      await onboardingClose.click()
    } catch {}

    await expect(
      page.getByRole('heading', { name: /What would you like to/ }).first()
    ).toBeVisible()

    // Open user menu dropdown in footer
    const menuButton = page.locator('[data-sidebar="footer"] button[aria-haspopup="menu"]')
    await menuButton.scrollIntoViewIfNeeded()
    await menuButton.click()
    await page.getByRole('menuitem', { name: 'Logout' }).click()

    await expect(page.getByRole('button', { name: 'Open menu' })).toBeVisible()
  })

  test('Forgot password form sends a reset email', async ({
    page,
    request
  }) => {
    const { email } = await createConfirmedUser(randomEmail('forgot'))

    const mailboxBefore = await request.get('http://localhost:54324/api/v1/messages')
    expect(mailboxBefore.ok()).toBeTruthy()
    const beforeJson = await mailboxBefore.json()
    const beforeCount = beforeJson.count ?? beforeJson.messages_count ?? 0

    await page.goto('/auth/forgot-password')
    await page.fill('#email', email)
    await page.click('button[type="submit"]')

    await expect(page.getByText('Check Your Email')).toBeVisible()

    await expect
      .poll(async () => {
        const mailboxAfter = await request.get(
          'http://localhost:54324/api/v1/messages'
        )
        const afterJson = await mailboxAfter.json()
        const afterCount = afterJson.count ?? afterJson.messages_count ?? 0
        return afterCount > beforeCount ? 1 : 0
      })
      .toBe(1)
  })

  test('Recovery link opens update password page and saves a new password', async ({
    page
  }) => {
    const email = randomEmail('recovery')
    const currentPassword = 'Mindcare.Auth.123!'
    const nextPassword = 'Mindcare.Auth.456!'
    const recoveryRedirect = 'http://localhost:3100/auth/update-password'
    const { adminClient } = await createConfirmedUser(email, currentPassword)

    const { data, error } = await adminClient.auth.admin.generateLink({
      type: 'recovery',
      email,
      options: {
        redirectTo: recoveryRedirect
      }
    })

    expect(error).toBeNull()
    expect(data.properties?.action_link).toBeTruthy()

    await page.goto(data.properties!.action_link)
    await page.waitForURL(/\/auth\/update-password/, { timeout: 30_000 })
    await page.fill('#password', nextPassword)
    await page.click('button[type="submit"]')

    await expect(page).toHaveURL('http://localhost:3100/')

    // Open user menu dropdown in footer
    const menuButton2 = page.locator('[data-sidebar="footer"] button[aria-haspopup="menu"]')
    await menuButton2.scrollIntoViewIfNeeded()
    await menuButton2.click()
    await page.getByRole('menuitem', { name: 'Logout' }).click()

    await page.goto('/auth/login')
    await page.fill('#email', email)
    await page.fill('#password', nextPassword)
    await page.click('button[type="submit"]')

    await expect(page).toHaveURL('http://localhost:3100/')

    // Close onboarding modal if visible
    const onboardingClose = page.getByRole('button', { name: 'Close' })
    try {
      await expect(onboardingClose).toBeVisible({ timeout: 5000 })
      await onboardingClose.click()
    } catch {}

    await expect(
      page.getByRole('heading', { name: /What would you like to/ }).first()
    ).toBeVisible()
  })
})
