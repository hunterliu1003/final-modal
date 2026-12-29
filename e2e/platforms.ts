import process from 'node:process'

export type PlatformName = 'vue' | 'react'

export interface Platform {
  port: number
  /** The owner of the open state decides alone: a change it ignores does not happen. Elsewhere the modal changes and tells. */
  controlled: boolean
}

/** Another one lets a second run of the suite work beside the first. */
const firstPort = Number(process.env.E2E_PORT ?? 4310)

export const PLATFORMS: Record<PlatformName, Platform> = {
  vue: { port: firstPort, controlled: false },
  react: { port: firstPort + 1, controlled: true },
}
