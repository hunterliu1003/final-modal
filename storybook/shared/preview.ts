import type { ProjectAnnotations, Renderer } from 'storybook/internal/types'
import addonA11y from '@storybook/addon-a11y'
import '../../packages/core/src/style.css'
import '../../examples/shared/src/theme.css'
import './stories.css'

export const shared = {
  addons: [addonA11y()],
  parameters: { layout: 'fullscreen' as const, controls: { expanded: true } },
  globalTypes: {
    theme: {
      description: 'Light or dark',
      toolbar: {
        items: [
          { value: 'light', title: 'Light', icon: 'sun' },
          { value: 'dark', title: 'Dark', icon: 'moon' },
        ],
      },
    },
  },
  initialGlobals: { theme: matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light' },
  beforeEach({ globals }) {
    document.documentElement.dataset.theme = globals.theme
  },
} satisfies ProjectAnnotations<Renderer> & { addons: unknown }
