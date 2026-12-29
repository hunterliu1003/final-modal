import process from 'node:process'

export type PlatformName = 'vue' | 'react' | 'svelte'

export interface Platform {
  port: number
  /** The owner of the open state decides alone: a change it ignores does not happen. Elsewhere the modal changes and tells. */
  controlled: boolean
  /** A part of the page can be hidden and come back with the state it had. */
  hidesTrees: boolean
  /** A close that was stopped tells the owner `true`, also when that never held anything else. Elsewhere it only hears of a change. */
  repeatsOpen: boolean
  /** A server also sends a closed modal that is kept mounted. Elsewhere that waits for the browser. */
  sendsClosed: boolean
  /** What opening from code rejects with when the manager was not installed, where an app has to install one. */
  missingManager?: RegExp
}

/** Another one lets a second run of the suite work beside the first. */
const firstPort = Number(process.env.E2E_PORT ?? 4310)

export const PLATFORMS: Record<PlatformName, Platform> = {
  vue: { port: firstPort, controlled: false, hidesTrees: true, repeatsOpen: true, sendsClosed: true, missingManager: /no active Vfm\. Did you forget to install vfm\?/ },
  react: { port: firstPort + 1, controlled: true, hidesTrees: true, repeatsOpen: false, sendsClosed: false },
  svelte: { port: firstPort + 2, controlled: false, hidesTrees: false, repeatsOpen: false, sendsClosed: true },
}
