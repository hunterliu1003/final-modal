import type { PlatformName } from './platforms'
import process from 'node:process'
import { defineConfig, devices } from '@playwright/test'
import { PLATFORMS } from './platforms'

const names = (process.env.PLATFORM?.split(',') ?? Object.keys(PLATFORMS)) as PlatformName[]
const viewport = { width: 1000, height: 700 }
/** A WebKit of `playwright run-server`: the one for macOS gets the mouse wrong while the screen is locked. */
const wsEndpoint = process.env.WEBKIT_SERVER

export default defineConfig<{ platform: PlatformName }>({
  testDir: 'specs',
  outputDir: `test-results/${process.env.E2E_PORT ?? 'default'}`,
  fullyParallel: true,
  timeout: 15_000,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? [['github'], ['list']] : 'line',
  use: { trace: 'retain-on-failure' },
  projects: names.flatMap((platform) => {
    const baseURL = `http://localhost:${PLATFORMS[platform].port}`
    return [
      {
        name: `${platform}-chromium`,
        /** Headless Chromium hides scrollbars, and with them everything that has to make up for them. */
        use: { ...devices['Desktop Chrome'], viewport, baseURL, platform, launchOptions: { ignoreDefaultArgs: ['--hide-scrollbars'] } },
      },
      {
        name: `${platform}-webkit`,
        use: { ...devices['Desktop Safari'], viewport, baseURL, platform, ...(wsEndpoint && { connectOptions: { wsEndpoint, exposeNetwork: '<loopback>' } }) },
      },
    ]
  }),
  webServer: names.map(platform => ({
    command: `node server.mjs ${platform} ${PLATFORMS[platform].port}`,
    port: PLATFORMS[platform].port,
    reuseExistingServer: !process.env.CI,
  })),
})
