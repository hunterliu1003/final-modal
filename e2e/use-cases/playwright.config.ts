import type { Project } from '@playwright/test'
import process from 'node:process'
import { defineConfig, devices } from '@playwright/test'

/** The same tests run against the example app of every platform. The artwork page has an address, so it is in an app of its own, with a router. */
const routed = {
  vue: 'vue-nuxt',
  react: 'react-next',
  svelte: 'svelte-kit',
  solid: 'solid-ssr',
  angular: 'angular-ssr',
  web: 'web-astro',
}
const ROUTED = 'artwork-page.spec.ts'
const platforms = (process.env.PLATFORM?.split(',') ?? Object.keys(routed)) as (keyof typeof routed)[]
/** The address of a single app that is served elsewhere, without a slash at its end. */
const address = process.env.BASE_URL
const port = Number(address ? new URL(address).port : process.env.E2E_PORT ?? 4330)
/** A WebKit of `playwright run-server`: the one for macOS gets the mouse wrong while the screen is locked. */
const wsEndpoint = process.env.WEBKIT_SERVER
const webkit = wsEndpoint && { connectOptions: { wsEndpoint, exposeNetwork: '<loopback>' } }

function projects(app: string, tests: Pick<Project, 'testMatch' | 'testIgnore'>): Project[] {
  const baseURL = `${address ?? `http://localhost:${port}/${app}`}/`
  return [
    { ...tests, name: `${app}-chromium`, grepInvert: /@phone/, use: { ...devices['Desktop Chrome'], baseURL } },
    { ...tests, name: `${app}-webkit`, grepInvert: /@phone/, use: { ...devices['Desktop Safari'], baseURL, ...webkit } },
    { ...tests, name: `${app}-android`, grepInvert: /@desktop/, use: { ...devices['Pixel 7'], baseURL } },
    { ...tests, name: `${app}-iphone`, grepInvert: /@desktop/, use: { ...devices['iPhone 15'], baseURL, ...webkit } },
  ]
}

export default defineConfig({
  testDir: '.',
  outputDir: `../test-results/use-cases-${port}`,
  fullyParallel: true,
  /** Without a graphics card, WebKit can take two seconds for a frame of a page full of pictures. */
  timeout: 40_000,
  expect: { timeout: 15_000 },
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? [['github'], ['list']] : 'line',
  use: { trace: 'retain-on-failure' },
  projects: platforms.flatMap(platform => [
    ...projects(platform, { testIgnore: ROUTED }),
    ...projects(routed[platform], { testMatch: ROUTED }),
  ]),
  webServer: address ? undefined : { command: `node server.mjs ${port}`, port, reuseExistingServer: !process.env.CI },
})
