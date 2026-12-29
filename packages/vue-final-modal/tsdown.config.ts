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
