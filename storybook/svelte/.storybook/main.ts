import { defineMain } from '@storybook/svelte-vite/node'
import { svelte } from '@sveltejs/vite-plugin-svelte'
import { mergeConfig } from 'vite'
import { reloadOnChange, shared, source } from '../../shared/main.ts'

export default defineMain({
  ...shared,
  framework: { name: '@storybook/svelte-vite', options: { docgen: false } },
  viteFinal: config => mergeConfig(config, {
    plugins: [svelte(), reloadOnChange],
    resolve: {
      alias: [
        { find: /^@final-modal\/core$/, replacement: source('core/src/index.ts') },
        { find: /^@final-modal\/svelte$/, replacement: source('svelte/src/index.ts') },
      ],
    },
  }),
})
