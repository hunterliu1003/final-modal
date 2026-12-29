import { defineMain } from '@storybook/react-vite/node'
import react from '@vitejs/plugin-react'
import { mergeConfig } from 'vite'
import { reloadOnChange, shared, source } from '../../shared/main.ts'

export default defineMain({
  ...shared,
  framework: '@storybook/react-vite',
  typescript: { reactDocgen: false },
  viteFinal: config => mergeConfig(config, {
    plugins: [react(), reloadOnChange],
    resolve: {
      alias: [
        { find: /^@final-modal\/core$/, replacement: source('core/src/index.ts') },
        { find: /^@final-modal\/react$/, replacement: source('react/src/index.ts') },
      ],
    },
  }),
})
