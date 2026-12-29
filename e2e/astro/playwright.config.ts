import type { Project } from '@playwright/test'
import process from 'node:process'
import { defineConfig, devices } from '@playwright/test'

const port = Number(process.env.E2E_PORT ?? 4340)
/** A WebKit of `playwright run-server`: the one for macOS gets the mouse wrong while the screen is locked. */
const wsEndpoint = process.env.WEBKIT_SERVER

function projects(name: string, baseURL: string): Project[] {
  const testMatch = `${name}.spec.ts`
  return [
    { name: `${name}-chromium`, testMatch, use: { ...devices['Desktop Chrome'], baseURL } },
    { name: `${name}-webkit`, testMatch, use: { ...devices['Desktop Safari'], baseURL, ...(wsEndpoint && { connectOptions: { wsEndpoint, exposeNetwork: '<loopback>' } }) } },
  ]
}

export default defineConfig({
  testDir: '.',
  outputDir: '../test-results/astro',
  fullyParallel: true,
  timeout: 15_000,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? [['github'], ['list']] : 'line',
  use: { trace: 'retain-on-failure' },
  projects: [
    ...projects('app', `http://localhost:${port}`),
    ...projects('example', `http://localhost:${port + 1}/astro/`),
  ],
  webServer: [
    { command: 'pnpm run serve', cwd: '../apps/astro', port, reuseExistingServer: !process.env.CI },
    { command: `node ../use-cases/server.mjs ${port + 1}`, port: port + 1, reuseExistingServer: !process.env.CI },
  ],
})
