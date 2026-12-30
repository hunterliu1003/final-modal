import { execSync } from 'node:child_process'
import { readFileSync } from 'node:fs'
import { defineConfig } from 'tsdown'

/** The classes of core reach nothing that is in a slot of the shadow root, so each rule is there for that as well. */
const CORE_STYLES = readFileSync(new URL('../core/src/style.css', import.meta.url), 'utf8')
  .replace(/\/\*.*?\*\//gs, '')
  .replace(/\s+/g, ' ')
  .replace(/\.vfm-[a-z][\w-]*/g, '$&, ::slotted($&)')
  .replace(/\.vfm(?:--absolute|--inset|--overlay|__overlay|--prevent-none)\b/g, '$&, ::slotted([slot="overlay"])')

const shared = {
  target: 'es2022',
  define: { CORE_STYLES: JSON.stringify(CORE_STYLES) },
}

export default defineConfig([
  {
    ...shared,
    entry: ['./src/index.ts', './src/define.ts'],
    platform: 'neutral',
    format: 'esm',
    dts: true,
    outExtensions: () => ({ js: '.js', dts: '.d.ts' }),
    copy: ['./src/style.css', '../core/src/style.css.d.ts'],
    /** Once `dist` is empty, and before publint looks for the manifest. */
    hooks: { 'build:before': () => void execSync('cem analyze', { stdio: 'inherit' }) },
    publint: true,
    attw: { profile: 'esm-only', excludeEntrypoints: ['./style.css', './custom-elements.json'] },
  },
  {
    ...shared,
    entry: { 'final-modal': './src/define.ts' },
    platform: 'browser',
    format: ['iife', 'esm'],
    globalName: 'FinalModal',
    outDir: 'dist/cdn',
    dts: false,
    minify: true,
    /** A page that loads this build has no other way to get them. */
    deps: { alwaysBundle: ['@final-modal/core', '@final-modal/scroll-lock', 'focus-trap', 'tabbable'] },
  },
])
