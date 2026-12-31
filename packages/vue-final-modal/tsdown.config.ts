import { readFileSync, writeFileSync } from 'node:fs'
import { defineConfig } from 'tsdown'

const vue = '../vue/dist'

export default defineConfig([
  {
    entry: 'src/index.ts',
    format: ['esm', 'cjs'],
    platform: 'neutral',
    dts: true,
    /** What pages load by URL, from a CDN: those cannot follow a dependency. */
    copy: [`${vue}/index.umd.js`, `${vue}/style.css`, `${vue}/style.css.d.ts`],
    hooks: {
      /** Runs once for each format. */
      'build:done': () => writeFileSync('dist/style.css', [`${vue}/style.css`, 'src/keyframes.css'].map(file => readFileSync(file, 'utf8')).join('\n')),
    },
    publint: true,
    attw: {
      excludeEntrypoints: ['style.css'],
      profile: 'node16',
      ignoreRules: ['cjs-resolves-to-esm'],
    },
  },
  {
    entry: { 'nuxt/module': 'src/nuxt/module.ts' },
    platform: 'node',
    format: 'esm',
    dts: true,
    /** Only reached through the inferred type of the module. */
    deps: { neverBundle: [/^@nuxt\//] },
    clean: false,
  },
])
