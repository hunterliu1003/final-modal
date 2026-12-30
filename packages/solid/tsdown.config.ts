import type { UserConfig } from 'tsdown'
import { defineConfig } from 'tsdown'
import solid from 'unplugin-solid/rolldown'

const shared: UserConfig = { entry: ['./src/index.ts'], format: 'esm', platform: 'neutral', target: 'es2022' }
/** Hydratable also in the browser: the output for tools that do not know the `solid` condition has to take over server HTML too. */
const compile = (generate: 'dom' | 'ssr') => [solid({ solid: { generate, hydratable: true, moduleName: '@solidjs/web' } })]

export default defineConfig([
  {
    ...shared,
    dts: true,
    outExtensions: () => ({ js: '.js', dts: '.d.ts' }),
    plugins: compile('dom'),
    copy: ['../core/src/style.css', '../core/src/style.css.d.ts'],
    publint: true,
    attw: { profile: 'esm-only', excludeEntrypoints: ['./style.css'] },
  },
  { ...shared, dts: false, clean: false, outExtensions: () => ({ js: '.server.js' }), plugins: compile('ssr') },
  /** The JSX itself, which an app compiles with its own settings. */
  { ...shared, dts: false, clean: false, outExtensions: () => ({ js: '.jsx' }) },
])
