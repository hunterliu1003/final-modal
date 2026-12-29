import process from 'node:process'
import { defineConfig, devices } from '@playwright/test'

/** The same tests run against the example app of every platform. */
const platforms = process.env.PLATFORM?.split(',') ?? ['vue']
const port = Number(process.env.E2E_PORT ?? 4330)
/** A WebKit of `playwright run-server`: the one for macOS gets the mouse wrong while the screen is locked. */
const wsEndpoint = process.env.WEBKIT_SERVER
const webkit = wsEndpoint && { connectOptions: { wsEndpoint, exposeNetwork: '<loopback>' } }

export default defineConfig({
  testDir: '.',
  outputDir: `../test-results/use-cases-${port}`,
  fullyParallel: true,
  timeout: 20_000,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? [['github'], ['list']] : 'line',
  use: { trace: 'retain-on-failure' },
  projects: platforms.flatMap((platform) => {
    const baseURL = `${process.env.BASE_URL ?? `http://localhost:${port}/${platform}`}/`
    return [
      { name: `${platform}-chromium`, grepInvert: /@phone/, use: { ...devices['Desktop Chrome'], baseURL } },
      { name: `${platform}-webkit`, grepInvert: /@phone/, use: { ...devices['Desktop Safari'], baseURL, ...webkit } },
      { name: `${platform}-android`, grepInvert: /@desktop/, use: { ...devices['Pixel 7'], baseURL } },
      { name: `${platform}-iphone`, grepInvert: /@desktop/, use: { ...devices['iPhone 15'], baseURL, ...webkit } },
    ]
  }),
  webServer: process.env.BASE_URL ? undefined : { command: `node server.mjs ${port}`, port, reuseExistingServer: !process.env.CI },
})
