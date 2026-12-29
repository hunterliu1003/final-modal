import { defineConfig } from 'tsdown'

export default defineConfig([
  {
    entry: ['./src/index.ts', './src/define.ts'],
    platform: 'neutral',
    target: 'es2022',
    format: 'esm',
    dts: true,
    outExtensions: () => ({ js: '.js', dts: '.d.ts' }),
    copy: ['../core/src/style.css', '../core/src/style.css.d.ts'],
  },
  {
    entry: { 'final-modal': './src/cdn.ts' },
    platform: 'browser',
    target: 'es2022',
    format: ['iife', 'esm'],
    globalName: 'FinalModal',
    outDir: 'dist/cdn',
    dts: false,
    minify: true,
    deps: { alwaysBundle: [/.*/] },
  },
])
