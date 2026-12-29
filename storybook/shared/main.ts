import type { Channel } from 'storybook/internal/channels'
import type { StorybookConfig } from 'storybook/internal/types'
import type { Plugin } from 'vite'
import process from 'node:process'
import { fileURLToPath } from 'node:url'
import { REQUEST_WHATS_NEW_DATA } from 'storybook/internal/core-events'

/** The source of a package instead of its build, so that a change in it is seen at once. */
export const source = (path: string) => fileURLToPath(new URL(`../../packages/${path}`, import.meta.url))

/** A hot update would leave the page with what a package adds to it once: its listeners, and its state on globalThis. */
export const reloadOnChange: Plugin = {
  name: 'reload-on-change',
  hotUpdate: {
    order: 'post',
    handler({ file, server }) {
      if (!file.startsWith(source('')))
        return
      /** Vite keeps it for the next page when none is open, and that one then never gets past loading. */
      if (server.ws.clients.size)
        this.environment.hot.send({ type: 'full-reload' })
      return []
    },
  },
}

export const shared = {
  stories: ['../stories/*.stories.*'],
  addons: ['@storybook/addon-a11y'],
  core: { disableTelemetry: true },
  features: {
    backgrounds: false,
    componentsManifest: false,
    /** So that a build has the warnings of the frameworks as well. */
    developmentModeForBuild: true,
    docgenServer: false,
    interactions: false,
    menuOnboardingChecklist: false,
    sidebarOnboardingChecklist: false,
  },
  storySorts: [{ order: ['FinalModal', 'FinalDialog', 'useModal'] }],
  refs: JSON.parse(process.env.STORYBOOK_REFS ?? '{}'),
  /** Storybook would ask storybook.js.org for news. `disableWhatsNewNotifications` only hides the message. */
  experimental_serverChannel(channel: Channel) {
    channel.removeAllListeners(REQUEST_WHATS_NEW_DATA)
    return channel
  },
} satisfies StorybookConfig & { experimental_serverChannel: unknown }
