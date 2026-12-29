import { defineConfig } from 'tsdown'

export default defineConfig({
  entry: ['./src/index.ts'],
  platform: 'neutral',
  target: 'es2022',
  format: ['esm', 'cjs'],
  dts: true,
  copy: ['../core/src/style.css', '../core/src/style.css.d.ts'],
  publint: true,
  attw: { profile: 'node16', excludeEntrypoints: ['./style.css'] },
})
