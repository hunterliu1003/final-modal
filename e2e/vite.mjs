import { createRequire } from 'node:module'
import path from 'node:path'
import { pathToFileURL } from 'node:url'

/** With the Vite and the vite.config.ts of the app. */
export async function bundle({ build: options, ...config }) {
  const { build } = await import(pathToFileURL(createRequire(path.join(config.root, 'package.json')).resolve('vite')).href)
  await build({ logLevel: 'warn', ...config, build: { minify: false, chunkSizeWarningLimit: Infinity, ...options } })
}

/** Builds a fixture app that has a src/client and a src/server. */
export default async function buildApp({ root, outDir, mode }) {
  const client = path.join(outDir, 'client')
  const server = path.join(outDir, 'server')
  await Promise.all([
    bundle({ root, mode, build: { outDir: client, sourcemap: true, rollupOptions: { input: path.join(root, 'src/client'), output: { entryFileNames: 'client.js' } } } }),
    bundle({ root, mode, build: { outDir: server, ssr: 'src/server', rollupOptions: { output: { entryFileNames: 'server.js' } } } }),
  ])
  const { render } = await import(pathToFileURL(path.join(server, 'server.js')).href)
  return { client, render }
}
