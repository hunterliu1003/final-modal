import { createRequire } from 'node:module'
import path from 'node:path'
import { pathToFileURL } from 'node:url'

/** Builds a fixture app that has a src/client and a src/server, with the Vite and the vite.config.ts of the app. */
export default async function buildApp({ root, outDir, mode }) {
  const { build } = await import(pathToFileURL(createRequire(path.join(root, 'package.json')).resolve('vite')).href)
  const shared = { root, mode, logLevel: 'warn' }
  const client = path.join(outDir, 'client')
  const server = path.join(outDir, 'server')
  await Promise.all([
    build({
      ...shared,
      build: { outDir: client, minify: false, sourcemap: true, chunkSizeWarningLimit: Infinity, rollupOptions: { input: path.join(root, 'src/client'), output: { entryFileNames: 'client.js' } } },
    }),
    build({ ...shared, build: { outDir: server, ssr: 'src/server', rollupOptions: { output: { entryFileNames: 'server.js' } } } }),
  ])
  const { render } = await import(pathToFileURL(path.join(server, 'server.js')).href)
  return { client, render }
}
