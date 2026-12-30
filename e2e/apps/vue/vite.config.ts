import vue from '@vitejs/plugin-vue'
import { defineConfig } from 'vite'

export default defineConfig({
  plugins: [vue({
    /** Vue 3.3 has both behind an option. */
    script: { defineModel: true, propsDestructure: true },
  })],
})
