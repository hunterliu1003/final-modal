import process from 'node:process'

/** One of the apps in `apps`. */
export type AppName = 'vue' | 'react' | 'svelte' | 'solid' | 'angular' | 'web'
export type PlatformName = AppName | 'vue-3.3' | 'react-18' | 'svelte-5.33'

/** What a platform does in its own way, so that the specs expect something else of it. */
export interface Platform {
  port: number
  app: AppName
  /** What the app runs on in place of its own packages. */
  packages?: string[]
  /** The owner of the open state decides alone: a change it ignores does not happen. Elsewhere the modal changes and tells. */
  controlled?: boolean
  /** A close that was stopped tells the owner `true`, also when that never held anything else. Elsewhere it only hears of a change. */
  repeatsOpen?: boolean
  /** A part of the page can be hidden and come back with the state it had. */
  hidesTrees?: boolean
  /** A server also sends a closed modal that is kept mounted. Elsewhere that waits for the browser. */
  sendsClosed?: boolean
  /** Something in the app has to render the modals that are opened from code. */
  needsContainer?: boolean
  /** The component of a modal opened from code can bind the open state as well. Elsewhere that would take it from who opens it. */
  bindsOpen?: boolean
  /** `open()` of a modal opened from code takes props, which a mounted one only has after a render. */
  opensWithProps?: boolean
  /** The page owns the elements of the modals it declares: they are always there, an open one covers the page from where it is written, and a closed one is hidden. */
  inPlace?: boolean
  /** A component has an element of its own, also in the page, so that a modal which stays where it is declared is not a child of what is around it. */
  keepsHosts?: boolean
  /** What a click changes is in the page some milliseconds later, which only the next click of a script can beat. */
  rendersLater?: boolean
  /** What opening from code rejects with when the manager was not installed, where an app has to install one. */
  missingManager?: RegExp
}

/** Another one lets a second run of the suite work beside the first. */
const firstPort = Number(process.env.E2E_PORT ?? 4310)

const vue: Platform = { app: 'vue', port: firstPort, repeatsOpen: true, hidesTrees: true, sendsClosed: true, needsContainer: true, bindsOpen: true, missingManager: /no active Vfm\. Did you forget to install vfm\?/ }
const react: Platform = { app: 'react', port: firstPort + 1, controlled: true, hidesTrees: true, needsContainer: true, opensWithProps: true }
const svelte: Platform = { app: 'svelte', port: firstPort + 2, sendsClosed: true, needsContainer: true, bindsOpen: true, opensWithProps: true }

export const PLATFORMS: Record<PlatformName, Platform> = {
  vue,
  react,
  svelte,
  'solid': { app: 'solid', port: firstPort + 3, controlled: true, hidesTrees: true, needsContainer: true, opensWithProps: true },
  'angular': { app: 'angular', port: firstPort + 4, repeatsOpen: true, hidesTrees: true, sendsClosed: true, keepsHosts: true, rendersLater: true, bindsOpen: true, opensWithProps: true },
  'web': { app: 'web', port: firstPort + 5, repeatsOpen: true, hidesTrees: true, inPlace: true },

  /** The oldest versions that the packages support. */
  'vue-3.3': { ...vue, port: firstPort + 6, packages: ['vue@3.3.0'] },
  'react-18': { ...react, port: firstPort + 7, packages: ['react@18.3.1', 'react-dom@18.3.1'] },
  /** With the last plugin that takes it. */
  'svelte-5.33': { ...svelte, port: firstPort + 10, packages: ['svelte@5.33.6', '@sveltejs/vite-plugin-svelte@6.2.4', 'vite@7.3.8'] },
}
