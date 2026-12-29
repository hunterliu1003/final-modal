import process from 'node:process'

export type PlatformName = 'vue' | 'react' | 'web'

export interface Platform {
  port: number
  /** The owner of the open state decides alone: a change it ignores does not happen. Elsewhere the modal changes and tells. */
  controlled: boolean
  /** A part of the page can be hidden and come back with the state it had. */
  hidesTrees: boolean
  /** A server sends a modal for the place that `appendTo` names, also a closed one that is kept mounted. Elsewhere it stands where it is declared until it has closed once. */
  portalsOnServer: boolean
  /** The page owns the elements of the modals it declares: they are always there, an open one covers the page from where it is written, and a closed one is hidden. */
  inPlace?: boolean
  /** What opens from code shows without a container. */
  needsNoContainer?: boolean
  /** What opening from code rejects with when the manager was not installed, where an app has to install one. */
  missingManager?: RegExp
}

/** Another one lets a second run of the suite work beside the first. */
const firstPort = Number(process.env.E2E_PORT ?? 4310)

export const PLATFORMS: Record<PlatformName, Platform> = {
  vue: { port: firstPort, controlled: false, hidesTrees: true, portalsOnServer: true, missingManager: /no active Vfm\. Did you forget to install vfm\?/ },
  react: { port: firstPort + 1, controlled: true, hidesTrees: true, portalsOnServer: false },
  web: { port: firstPort + 5, controlled: false, hidesTrees: true, portalsOnServer: false, inPlace: true, needsNoContainer: true },
}
