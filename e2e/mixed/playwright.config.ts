import process from 'node:process'
import { defineConfig, devices } from '@playwright/test'
import { FRAMEWORKS } from './island'

const port = Number(process.env.E2E_PORT ?? 4350)
const viewport = { width: 1000, height: 700 }
/** A WebKit of `playwright run-server`: the one for macOS gets the mouse wrong while the screen is locked. */
const wsEndpoint = process.env.WEBKIT_SERVER

export default defineConfig({
  testDir: '.',
  outputDir: '../test-results/mixed',
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? [['github'], ['list']] : 'line',
  use: { baseURL: `http://localhost:${port}`, trace: 'retain-on-failure' },
  projects: [
    { name: 'chromium', use: { ...devices['Desktop Chrome'], viewport, launchOptions: { ignoreDefaultArgs: ['--hide-scrollbars'] } } },
    { name: 'webkit', use: { ...devices['Desktop Safari'], viewport, ...(wsEndpoint && { connectOptions: { wsEndpoint, exposeNetwork: '<loopback>' } }) } },
  ],
  webServer: {
    command: `node server.mjs ${port} ${FRAMEWORKS.join(' ')}`,
    port,
    timeout: 120_000,
    reuseExistingServer: !process.env.CI,
  },
})
