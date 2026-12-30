import { createRequire } from 'node:module'
import path from 'node:path'
import { pathToFileURL } from 'node:url'

/** With the Vite and the vite.config.ts of the app. */
export async function bundle({ build: options, ...config }) {
  const { build } = await import(pathToFileURL(createRequire(path.join(config.root, 'package.json')).resolve('vite')).href)
  await build({ logLevel: 'warn', ...config, build: { minify: false, chunkSizeWarningLimit: Infinity, ...options } })
}

/** Builds a fixture app that has a src/client and a src/server. `root` has the versions it runs on. */
export default async function buildApp({ app, root, outDir, mode }) {
  const client = path.join(outDir, 'client')
  const server = path.join(outDir, 'server')
  const { dependencies } = createRequire(path.join(root, 'package.json'))('./package.json')
  /** The packages of the workspace would find the versions they are developed with. */
  const resolve = { dedupe: Object.keys(dependencies) }
  const entry = 'preact' in dependencies ? 'src/preact' : 'src/client'
  await Promise.all([
    bundle({ root, mode, resolve, build: { outDir: client, sourcemap: true, rollupOptions: { input: path.join(app, entry), output: { entryFileNames: 'client.js' } } } }),
    bundle({ root, mode, resolve, build: { outDir: server, ssr: path.join(app, 'src/server'), rollupOptions: { output: { entryFileNames: 'server.js' } } } }),
  ])
  const { render } = await import(pathToFileURL(path.join(server, 'server.js')).href)
  return { client, render }
}
