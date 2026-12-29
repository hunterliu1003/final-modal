import process from 'node:process'

export type PlatformName = 'vue' | 'react' | 'angular'

export interface Platform {
  port: number
  /** The owner of the open state decides alone: a change it ignores does not happen. Elsewhere the modal changes and tells. */
  controlled: boolean
  /** A part of the page can be hidden and come back with the state it had. */
  hidesTrees: boolean
  /** A server also sends a closed modal that is kept mounted: for the place that `appendTo` names, or where it is declared. Elsewhere it sends only an open one. */
  portalsOnServer: boolean
  /** Something in the app has to render the modals that are opened from code. Elsewhere they show beside the component that opens them. */
  needsContainer: boolean
  /** A component has an element of its own, also in the page, so that a modal which stays where it is declared is not a child of what is around it. */
  keepsHosts: boolean
  /** What a click changes is in the page before the next click. Elsewhere it is a few milliseconds later, which only a script can beat. */
  rendersAtOnce: boolean
  /** What opening from code rejects with when the manager was not installed, where an app has to install one. */
  missingManager?: RegExp
}

/** Another one lets a second run of the suite work beside the first. */
const firstPort = Number(process.env.E2E_PORT ?? 4310)

export const PLATFORMS: Record<PlatformName, Platform> = {
  vue: { port: firstPort, controlled: false, hidesTrees: true, portalsOnServer: true, needsContainer: true, keepsHosts: false, rendersAtOnce: true, missingManager: /no active Vfm\. Did you forget to install vfm\?/ },
  react: { port: firstPort + 1, controlled: true, hidesTrees: true, portalsOnServer: false, needsContainer: true, keepsHosts: false, rendersAtOnce: true },
  angular: { port: firstPort + 4, controlled: false, hidesTrees: true, portalsOnServer: true, needsContainer: false, keepsHosts: true, rendersAtOnce: false },
}
