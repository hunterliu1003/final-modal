import { defineConfig } from 'tsdown'

export default defineConfig({
  entry: 'src/index.ts',
  format: ['esm', 'cjs'],
  fixedExtension: true,
  dts: true,
  publint: true,
  attw: { profile: 'node16' },
})
