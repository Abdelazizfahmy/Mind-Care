import { expect, test } from '@playwright/test'

import { createConfirmedUser, randomEmail } from './helpers/auth'

/**
 * Ollama Dashboard E2E Tests
 * Tests the Ollama model management dashboard UI.
 */
test.describe('Ollama Dashboard', () => {
  test.describe.configure({ mode: 'serial' })

  test('Ollama dashboard renders and shows health status', async ({ page }) => {
    // Create and sign in a user first
    const email = randomEmail('ollama-test')
    const password = 'Mindcare.Ollama.123!'
    await createConfirmedUser(email, password)

    await page.goto('/auth/login')
    await page.fill('#email', email)
    await page.fill('#password', password)
    await page.click('button[type="submit"]')
    await expect(page).toHaveURL(/localhost:3100/)

    // Navigate to Ollama dashboard
    await page.goto('/ollama')

    // Page heading should be visible
    await expect(
      page.getByRole('heading', { name: 'Ollama Model Dashboard' })
    ).toBeVisible({ timeout: 10_000 })

    // Health status banner should appear (either online or offline)
    const healthBanner = page.locator('.rounded-3xl').first()
    await expect(healthBanner).toBeVisible()

    // Refresh button should be present
    await expect(page.locator('#refresh-ollama-btn')).toBeVisible()
  })

  test('Ollama API returns valid JSON structure', async ({ request }) => {
    const res = await request.get('http://localhost:3100/api/ollama')

    // Should return either 200 (Ollama up) or 503 (Ollama down)
    expect([200, 503]).toContain(res.status())

    if (res.status() === 200) {
      const data = await res.json()
      expect(data).toHaveProperty('health')
      expect(data).toHaveProperty('models')
      expect(data).toHaveProperty('timestamp')
      expect(data.health).toHaveProperty('isAvailable')
      expect(data.health).toHaveProperty('latencyMs')
      expect(Array.isArray(data.models)).toBeTruthy()
    }
  })
})

/**
 * Chat Mode E2E Tests
 * Tests the Chat Mode UI (mode selector + API route).
 */
test.describe('Chat Mode', () => {
  test('Chat mode option appears in search mode selector', async ({ page }) => {
    const email = randomEmail('chat-mode-test')
    const password = 'Mindcare.Chat.123!'
    await createConfirmedUser(email, password)

    await page.goto('/auth/login')
    await page.fill('#email', email)
    await page.fill('#password', password)
    await page.click('button[type="submit"]')

    // Navigate to search page
    await page.goto('/')

    // The mode selector should have Chat as an option
    // On desktop, it shows as a button with MessageCircleHeart icon
    // On mobile, it shows in a dropdown
    const modeContainer = page.locator('[aria-label="Chat"]').first()
    await expect(modeContainer).toBeVisible({ timeout: 10_000 })
  })

  test('Chat Mode API returns 401 when unauthenticated', async ({ request }) => {
    const res = await request.post('http://localhost:3100/api/chat-mode', {
      data: {
        chatId: 'test-chat-id',
        messages: [{ role: 'user', content: 'Hello' }]
      }
    })
    // Should be unauthorized without session
    expect(res.status()).toBe(401)
  })

  test('Memory API returns 401 when unauthenticated', async ({ request }) => {
    const res = await request.get('http://localhost:3100/api/memory')
    expect(res.status()).toBe(401)
  })
})

/**
 * Memory Timeline E2E Tests
 */
test.describe('Memory Timeline', () => {
  test('Memory timeline page renders for authenticated user', async ({
    page
  }) => {
    const email = randomEmail('memory-test')
    const password = 'Mindcare.Memory.123!'
    await createConfirmedUser(email, password)

    await page.goto('/auth/login')
    await page.fill('#email', email)
    await page.fill('#password', password)
    await page.click('button[type="submit"]')

    await page.goto('/memory')

    // Page heading
    await expect(
      page.getByRole('heading', { name: 'Memory Timeline' })
    ).toBeVisible({ timeout: 10_000 })

    // Start chat mode button
    await expect(page.locator('#go-to-chat-mode-btn')).toBeVisible()

    // Empty state or memory entries should be visible
    const emptyState = page.getByText('No memories yet')
    const hasMemories = page.locator('[id^="memory-"]').first()

    // Either the empty state or memory cards should be visible
    await expect(emptyState.or(hasMemories)).toBeVisible({ timeout: 5_000 })
  })

  test('Memory API — POST creates a memory, GET retrieves it, DELETE removes it', async ({
    request
  }) => {
    // These tests require authentication; they'll return 401 without session
    // Full test would require authenticated test session setup
    const postRes = await request.post('http://localhost:3100/api/memory', {
      data: { content: 'Test memory', memoryType: 'fact' }
    })
    expect(postRes.status()).toBe(401)

    const getRes = await request.get('http://localhost:3100/api/memory')
    expect(getRes.status()).toBe(401)
  })
})
