import solid from '@solidjs/vite-plugin'
import { defineMain } from 'storybook-solidjs-vite/node'
import { mergeConfig } from 'vite'
import { reloadOnChange, shared, source } from '../../shared/main.ts'

export default defineMain({
  ...shared,
  framework: { name: 'storybook-solidjs-vite', options: { docgen: false } },
  viteFinal: config => mergeConfig(config, {
    plugins: [solid(), reloadOnChange],
    resolve: {
      alias: [
        { find: /^@final-modal\/core$/, replacement: source('core/src/index.ts') },
        { find: /^@final-modal\/solid$/, replacement: source('solid/src/index.ts') },
      ],
    },
  }),
})
