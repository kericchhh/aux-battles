import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { defineConfig, devices } from '@playwright/test'

const databaseUrl = process.env.E2E_DATABASE_URL
if (!databaseUrl) {
  throw new Error('Set E2E_DATABASE_URL to a disposable, migrated PostgreSQL database.')
}

const webUrl = 'http://127.0.0.1:5181'

export default defineConfig({
  testDir: './e2e',
  forbidOnly: !!process.env.CI,
  reporter: process.env.CI ? [['github'], ['list']] : 'list',
  expect: { timeout: 10_000 },
  use: { baseURL: webUrl, trace: 'retain-on-failure' },
  projects: [{ name: 'chromium', use: { ...devices['Desktop Chrome'] } }],
  webServer: [
    {
      command: 'go run ./cmd/api',
      cwd: '..',
      url: 'http://127.0.0.1:8080/healthz',
      reuseExistingServer: false,
      timeout: 120_000,
      env: {
        APP_ENV: '',
        DATABASE_URL: databaseUrl,
        MEDIA_ROOT: mkdtempSync(join(tmpdir(), 'aux-e2e-media-')),
      },
    },
    {
      command: 'pnpm exec vite --host 127.0.0.1 --port 5181 --strictPort',
      url: webUrl,
      reuseExistingServer: false,
      env: { API_URL: 'http://127.0.0.1:8080' },
    },
  ],
})
