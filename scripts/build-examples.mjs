/**
 * Builds example apps with the packages of this repo, as static pages for the address `/<name>/`: `node scripts/build-examples.mjs vue vue-nuxt`.
 * What it writes is in the `dist` of each app. With `--docs`, the address is `/examples/<name>/`, and `docs/.examples` has them for the docs to embed.
 */
import { execFileSync } from 'node:child_process'
import { cpSync, rmSync } from 'node:fs'
import path from 'node:path'
import process from 'node:process'

/** Vite finds the files of an app from any address. An app with a router has to know the one it will have. */
const BUILDS = {
  'astro': base => ({ script: 'build', args: ['--base', base] }),
  'vue-nuxt': base => ({ script: 'generate', env: { NUXT_APP_BASE_URL: base } }),
  'react-next': base => ({ script: 'build:static', env: { BASE_PATH: base.slice(0, -1) } }),
  'svelte-kit': base => ({ script: 'build:static', env: { BASE_PATH: base.slice(0, -1) } }),
  'solid-ssr': base => ({ script: 'build:static', args: ['--base', base] }),
  'angular-ssr': base => ({ script: 'build:static', args: ['--base-href', base] }),
  'web-astro': base => ({ script: 'build', args: ['--base', base] }),
}

const forDocs = process.argv.includes('--docs')
const names = process.argv.slice(2).filter(arg => arg !== '--docs')
const root = path.resolve(import.meta.dirname, '..')
execFileSync(process.execPath, [path.join(import.meta.dirname, 'link-example.mjs'), ...names], { stdio: 'inherit' })

for (const name of names) {
  const cwd = path.join(root, 'examples', name)
  const { script, args = [], env } = BUILDS[name]?.(forDocs ? `/examples/${name}/` : `/${name}/`) ?? { script: 'build' }
  execFileSync('npm', ['run', script, '--', ...args], { cwd, env: { ...process.env, ...env }, stdio: 'inherit' })
  if (forDocs) {
    const target = path.join(root, 'docs/.examples', name)
    rmSync(target, { recursive: true, force: true })
    /** Nuxt makes `dist` a link. */
    cpSync(path.join(cwd, 'dist'), target, { recursive: true, dereference: true })
  }
}
