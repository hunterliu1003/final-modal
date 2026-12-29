import type { ReactNode } from 'react'
import { useEffect } from 'react'
import { GLOBALS_UPDATED, SET_CURRENT_STORY, SET_GLOBALS, UPDATE_GLOBALS } from 'storybook/internal/core-events'
import { addons, types, useStorybookApi, useStorybookState } from 'storybook/manager-api'
import { themes } from 'storybook/theming'

/** The Storybook that an event comes from, when it is not the one whose window this is. */
interface Sender {
  refId?: string | null
}

const frameOf = (refId?: string | null) => refId ? `storybook-ref-${refId}` : 'storybook-preview-iframe'

export function setUpManager(platform: string) {
  addons.setConfig({ theme: { ...themes.normal, brandTitle: `Final Modal for ${platform}` } })

  /** A Storybook keeps its globals, and with them the theme, from the stories of the others in its window. */
  addons.register('globals-for-all', (api) => {
    const send = (target: string) => api.emit(UPDATE_GLOBALS, { globals: api.getGlobals(), options: { target } })

    api.on(SET_GLOBALS, function (this: Sender) {
      if (this.refId)
        send(frameOf(this.refId))
    })
    api.on(GLOBALS_UPDATED, function (this: Sender) {
      if (!this.refId)
        document.querySelectorAll('[id^="storybook-ref-"][data-is-loaded]').forEach(({ id }) => send(id))
    })
  })

  addons.register('same-story', () => {
    /** Around the story, as a tool is gone when the toolbar is hidden. */
    addons.add('same-story/preview', { type: types.PREVIEW, render: SameStory })
  })
}

/** From a story to the one with the same id in another Storybook, the window does not tell the other to show it. */
function SameStory({ children }: { children?: ReactNode }) {
  const api = useStorybookApi()
  const { storyId, refId, viewMode } = useStorybookState()

  useEffect(() => {
    api.emit(SET_CURRENT_STORY, { storyId, viewMode, options: { target: frameOf(refId) } })
  }, [refId])

  return children
}
