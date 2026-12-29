import process from 'node:process'
import { defineConfig, devices } from '@playwright/test'

const port = Number(process.env.E2E_PORT ?? 4340)
/** A WebKit of `playwright run-server`: the one for macOS gets the mouse wrong while the screen is locked. */
const wsEndpoint = process.env.WEBKIT_SERVER

export default defineConfig({
  testDir: '.',
  outputDir: '../test-results/astro',
  fullyParallel: true,
  timeout: 15_000,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? [['github'], ['list']] : 'line',
  use: { trace: 'retain-on-failure', baseURL: `http://localhost:${port}` },
  projects: [
    { name: 'chromium', use: devices['Desktop Chrome'] },
    { name: 'webkit', use: { ...devices['Desktop Safari'], ...(wsEndpoint && { connectOptions: { wsEndpoint, exposeNetwork: '<loopback>' } }) } },
  ],
  webServer: { command: 'pnpm run serve', cwd: '../apps/astro', port, reuseExistingServer: !process.env.CI },
})
