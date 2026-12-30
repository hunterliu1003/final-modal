import type { PlatformName } from './platforms'
import process from 'node:process'
import { defineConfig, devices } from '@playwright/test'
import { PLATFORMS } from './platforms'

/** Without a choice, those with the newest versions. */
const names = (process.env.PLATFORM?.split(',') ?? Object.keys(PLATFORMS).filter(name => !PLATFORMS[name as PlatformName].packages)) as PlatformName[]
const viewport = { width: 1000, height: 700 }
/** A WebKit of `playwright run-server`: the one for macOS gets the mouse wrong while the screen is locked. */
const wsEndpoint = process.env.WEBKIT_SERVER

export default defineConfig<{ platformName: PlatformName }>({
  testDir: 'specs',
  outputDir: `test-results/${process.env.E2E_PORT ?? 'default'}`,
  fullyParallel: true,
  timeout: 15_000,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? [['github'], ['list']] : 'line',
  use: { trace: 'retain-on-failure' },
  projects: names.flatMap((platformName) => {
    const baseURL = `http://localhost:${PLATFORMS[platformName].port}`
    return [
      {
        name: `${platformName}-chromium`,
        /** Headless Chromium hides scrollbars, and with them everything that has to make up for them. */
        use: { ...devices['Desktop Chrome'], viewport, baseURL, platformName, launchOptions: { ignoreDefaultArgs: ['--hide-scrollbars'] } },
      },
      {
        name: `${platformName}-webkit`,
        use: { ...devices['Desktop Safari'], viewport, baseURL, platformName, ...(wsEndpoint && { connectOptions: { wsEndpoint, exposeNetwork: '<loopback>' } }) },
      },
    ]
  }),
  webServer: names.map((name) => {
    const { app, port, packages = [] } = PLATFORMS[name]
    return {
      command: `node server.mjs ${[app, port, ...packages].join(' ')}`,
      port,
      timeout: 120_000,
      reuseExistingServer: !process.env.CI,
    }
  }),
})
