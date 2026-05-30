# Instructions

- Following Playwright test failed.
- Explain why, be concise, respect Playwright best practices.
- Provide a snippet of code with the fix, if possible.

# Test info

- Name: auth.spec.ts >> Auth flows >> User can sign up, log in, and log out
- Location: tests\auth.spec.ts:12:7

# Error details

```
Test timeout of 60000ms exceeded.
```

```
Error: page.fill: Test timeout of 60000ms exceeded.
Call log:
  - waiting for locator('#email')

```

# Page snapshot

```yaml
- generic:
  - generic [active]:
    - generic [ref=e3]:
      - generic [ref=e4]:
        - generic [ref=e5]:
          - navigation [ref=e6]:
            - button "previous" [disabled] [ref=e7]:
              - img "previous" [ref=e8]
            - generic [ref=e10]:
              - generic [ref=e11]: 1/
              - text: "1"
            - button "next" [disabled] [ref=e12]:
              - img "next" [ref=e13]
          - img
        - generic [ref=e15]:
          - link "Next.js 16.2.4 (stale) Turbopack" [ref=e16] [cursor=pointer]:
            - /url: https://nextjs.org/docs/messages/version-staleness
            - img [ref=e17]
            - generic "There is a newer version (16.2.6) available, upgrade recommended!" [ref=e19]: Next.js 16.2.4 (stale)
            - generic [ref=e20]: Turbopack
          - img
      - dialog "Build Error" [ref=e22]:
        - generic [ref=e25]:
          - generic [ref=e26]:
            - generic [ref=e27]:
              - generic [ref=e29]: Build Error
              - generic [ref=e30]:
                - button "Copy Error Info" [ref=e31] [cursor=pointer]:
                  - img [ref=e32]
                - link "Go to related documentation" [ref=e34] [cursor=pointer]:
                  - /url: https://nextjs.org/docs/app/api-reference/directives/use-client
                  - img [ref=e35]
                - button "Attach Node.js inspector" [ref=e37] [cursor=pointer]:
                  - img [ref=e38]
            - generic [ref=e47]: "You're importing a module that depends on `useEffect` into a React Server Component module. This API is only available in Client Components. To fix, mark the file (or its parent) with the `\"use client\"` directive."
          - generic [ref=e49]:
            - generic [ref=e51]:
              - img [ref=e53]
              - generic [ref=e56]: ./components/user-menu.tsx (1:10)
              - button "Open in editor" [ref=e57] [cursor=pointer]:
                - img [ref=e59]
            - generic [ref=e62]:
              - generic [ref=e63]:
                - text: "You're importing a module that depends on `useEffect` into a React Server Component module. This API is only available in Client Components. To fix, mark the file (or its parent) with the `\"use client\"` directive. Learn more:"
                - link "https://nextjs.org/docs/app/api-reference/directives/use-client" [ref=e64] [cursor=pointer]:
                  - /url: https://nextjs.org/docs/app/api-reference/directives/use-client
              - text: ">"
              - generic [ref=e65]: 1 |
              - text: import
              - generic [ref=e66]: "{ useEffect, useRef, useState }"
              - text: from 'react'
              - generic [ref=e67]: "|"
              - text: ^^^^^^^^^
              - generic [ref=e68]: 2 |
              - text: import
              - generic [ref=e69]: "{ useRouter }"
              - text: from 'next/navigation'
              - generic [ref=e70]: 3 |
              - generic [ref=e71]: 4 |
              - text: import
              - generic [ref=e72]: "{"
              - text: User
              - generic [ref=e73]: "}"
              - text: from '@supabase/supabase-js'
              - generic [ref=e74]: "Ecmascript file had an error Import trace: Server Component: ./components/user-menu.tsx ./components/app-sidebar.tsx ./app/layout.tsx"
        - generic [ref=e75]: "1"
        - generic [ref=e76]: "2"
    - generic [ref=e81] [cursor=pointer]:
      - button "Open Next.js Dev Tools" [ref=e82]:
        - img [ref=e83]
      - button "Open issues overlay" [ref=e87]:
        - generic [ref=e88]:
          - generic [ref=e89]: "0"
          - generic [ref=e90]: "1"
        - generic [ref=e91]: Issue
  - alert [ref=e92]
```

# Test source

```ts
  1   | import { expect, test } from '@playwright/test'
  2   | 
  3   | import {
  4   |   createConfirmedUser,
  5   |   createServiceClient,
  6   |   randomEmail
  7   | } from './helpers/auth'
  8   | 
  9   | test.describe('Auth flows', () => {
  10  |   test.describe.configure({ mode: 'serial' })
  11  | 
  12  |   test('User can sign up, log in, and log out', async ({ page }) => {
  13  |     const email = randomEmail('signup')
  14  |     const password = 'Mindcare.Auth.123!'
  15  |     const adminClient = createServiceClient()
  16  | 
  17  |     await page.goto('/auth/sign-up')
> 18  |     await page.fill('#email', email)
      |                ^ Error: page.fill: Test timeout of 60000ms exceeded.
  19  |     await page.fill('#password', password)
  20  |     await page.fill('#repeat-password', password)
  21  |     await page.click('button[type="submit"]')
  22  | 
  23  |     await expect(page).toHaveURL(/\/auth\/sign-up-success$/)
  24  |     await expect(
  25  |       page.getByRole('heading', { name: 'Your account is ready' }).first()
  26  |     ).toBeVisible()
  27  | 
  28  |     await expect
  29  |       .poll(async () => {
  30  |         const { data, error } = await adminClient
  31  |           .from('users')
  32  |           .select('role')
  33  |           .eq('email', email)
  34  |           .maybeSingle()
  35  | 
  36  |         if (error) {
  37  |           throw error
  38  |         }
  39  | 
  40  |         return data?.role ?? null
  41  |       })
  42  |       .toBe('user')
  43  | 
  44  |     await page.goto('/auth/login')
  45  |     await page.fill('#email', email)
  46  |     await page.fill('#password', password)
  47  |     await page.click('button[type="submit"]')
  48  | 
  49  |     await expect(page).toHaveURL('http://localhost:3100/')
  50  |     await expect(
  51  |       page.getByRole('heading', { name: /What would you like to/ }).first()
  52  |     ).toBeVisible()
  53  | 
  54  |     await page.locator('[data-sidebar="footer"] [data-sidebar="menu-button"]').click()
  55  |     await page.getByText('Logout').click()
  56  | 
  57  |     await expect(page.getByRole('button', { name: 'Open menu' })).toBeVisible()
  58  |   })
  59  | 
  60  |   test('Forgot password form sends a reset email', async ({
  61  |     page,
  62  |     request
  63  |   }) => {
  64  |     const { email } = await createConfirmedUser(randomEmail('forgot'))
  65  | 
  66  |     const mailboxBefore = await request.get('http://localhost:54324/api/v1/messages')
  67  |     expect(mailboxBefore.ok()).toBeTruthy()
  68  |     const beforeJson = await mailboxBefore.json()
  69  |     const beforeCount = beforeJson.count ?? beforeJson.messages_count ?? 0
  70  | 
  71  |     await page.goto('/auth/forgot-password')
  72  |     await page.fill('#email', email)
  73  |     await page.click('button[type="submit"]')
  74  | 
  75  |     await expect(page.getByText('Check Your Email')).toBeVisible()
  76  | 
  77  |     await expect
  78  |       .poll(async () => {
  79  |         const mailboxAfter = await request.get(
  80  |           'http://localhost:54324/api/v1/messages'
  81  |         )
  82  |         const afterJson = await mailboxAfter.json()
  83  |         const afterCount = afterJson.count ?? afterJson.messages_count ?? 0
  84  |         return afterCount > beforeCount ? 1 : 0
  85  |       })
  86  |       .toBe(1)
  87  |   })
  88  | 
  89  |   test('Recovery link opens update password page and saves a new password', async ({
  90  |     page
  91  |   }) => {
  92  |     const email = randomEmail('recovery')
  93  |     const currentPassword = 'Mindcare.Auth.123!'
  94  |     const nextPassword = 'Mindcare.Auth.456!'
  95  |     const recoveryRedirect = 'http://localhost:3100/auth/update-password'
  96  |     const { adminClient } = await createConfirmedUser(email, currentPassword)
  97  | 
  98  |     const { data, error } = await adminClient.auth.admin.generateLink({
  99  |       type: 'recovery',
  100 |       email,
  101 |       options: {
  102 |         redirectTo: recoveryRedirect
  103 |       }
  104 |     })
  105 | 
  106 |     expect(error).toBeNull()
  107 |     expect(data.properties?.action_link).toBeTruthy()
  108 | 
  109 |     await page.goto(data.properties!.action_link)
  110 |     await page.waitForURL(/\/auth\/update-password/, { timeout: 30_000 })
  111 |     await page.fill('#password', nextPassword)
  112 |     await page.click('button[type="submit"]')
  113 | 
  114 |     await expect(page).toHaveURL('http://localhost:3100/')
  115 | 
  116 |     await page.locator('[data-sidebar="footer"] [data-sidebar="menu-button"]').click()
  117 |     await page.getByText('Logout').click()
  118 | 
```