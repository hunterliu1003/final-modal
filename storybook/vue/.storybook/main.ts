import { defineMain } from '@storybook/vue3-vite/node'
import vue from '@vitejs/plugin-vue'
import { mergeConfig } from 'vite'
import { reloadOnChange, shared, source } from '../../shared/main.ts'

export default defineMain({
  ...shared,
  framework: { name: '@storybook/vue3-vite', options: { docgen: false } },
  viteFinal: config => mergeConfig(config, {
    plugins: [vue(), reloadOnChange],
    resolve: {
      alias: [
        { find: /^@final-modal\/core$/, replacement: source('core/src/index.ts') },
        { find: /^@final-modal\/vue$/, replacement: source('vue/src/index.ts') },
        { find: /^~\//, replacement: source('vue/src/') },
      ],
    },
  }),
})
