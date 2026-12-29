import type { UserConfig } from 'tsdown'
import path from 'node:path'
import process from 'node:process'
import { defineConfig } from 'tsdown'
import Vue from 'unplugin-vue/rolldown'

function library(): UserConfig {
  return {
    entry: ['./src/index.ts'],
    platform: 'neutral',
    plugins: [Vue({ isProduction: true })],
    alias: {
      '~': path.resolve(import.meta.dirname, 'src'),
    },
    define: {
      __DEV__: JSON.stringify(!process.env.prod),
    },
  }
}

export default defineConfig([
  {
    ...library(),
    format: ['esm', 'cjs'],
    copy: ['../core/src/style.css', '../core/src/style.css.d.ts'],
    dts: { vue: true },
    publint: true,
    attw: {
      /** style.css is not a JS entry; the Nuxt module is ESM-only by design, so node10 and CJS resolution do not apply to it. */
      excludeEntrypoints: ['style.css'],
      profile: 'node16',
      ignoreRules: ['cjs-resolves-to-esm'],
    },
  },
  {
    ...library(),
    platform: 'browser',
    format: ['umd'],
    /** A page that loads this build has no other way to get them. */
    deps: { alwaysBundle: ['vue-use-template', '@final-modal/core', '@final-modal/scroll-lock', 'focus-trap', 'tabbable'] },
    /** Only CDN users load it, and they have no build step of their own to minify it. */
    minify: true,
    outputOptions: {
      name: 'VueFinalModal',
      globals: { vue: 'Vue' },
    },
  },
  {
    /** The Nuxt module and its runtime plugin, served as `@final-modal/vue/nuxt`. The plugin must import the package itself, not the sources, so the app and the plugin share one vfm. */
    entry: {
      'nuxt/module': './src/nuxt/module.ts',
      'nuxt/runtime/plugin': './src/nuxt/runtime/plugin.ts',
      'nuxt/runtime/server': './src/nuxt/runtime/server.ts',
    },
    platform: 'node',
    format: ['esm'],
    /** `@nuxt/schema` is only reached through the inferred module type; left external, its declarations are not inlined. */
    deps: { neverBundle: [/^@nuxt\//, /^nuxt(\/|$)/, /^#/, '@final-modal/vue'] },
    dts: true,
    /** Both builds write into dist; the package build script empties it first. */
    clean: false,
  },
])
