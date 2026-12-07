import { type Browser, expect, test } from '@playwright/test'

const run = Date.now().toString(36)

async function register(browser: Browser, baseURL: string | undefined, username: string) {
  const context = await browser.newContext({ baseURL, reducedMotion: 'reduce' })
  const page = await context.newPage()
  await page.goto('/register')
  await page.getByLabel('Username').fill(username)
  await page.getByLabel('Email').fill(`${username}@example.test`)
  await page.getByLabel('Password').fill('correct-horse-battery')
  await page.getByRole('button', { name: 'Create account' }).click()
  await expect(page).toHaveURL('/')
  return page
}

test('two players register, host a battle and join it', async ({ browser, baseURL }) => {
  const host = await register(browser, baseURL, `host_${run}`)
  await host.getByRole('button', { name: 'Create battle' }).click()
  await expect(host).toHaveURL(/\/battles\/[\w-]+$/)
  const code = (await host.getByLabel('Invite code').textContent())?.trim() ?? ''
  expect(code).toMatch(/^[A-Z0-9]{6}$/)

  const guest = await register(browser, baseURL, `guest_${run}`)
  await guest.getByRole('tab', { name: 'Join' }).click()
  await guest.getByLabel('Invite code').fill(code)
  await guest.getByRole('button', { name: 'Join battle' }).click()

  await expect(guest).toHaveURL(host.url())
  await expect(guest.getByRole('heading', { name: 'Your lineup' })).toBeVisible()
  await expect(host.getByRole('heading', { name: 'Your lineup' })).toBeVisible()
})
