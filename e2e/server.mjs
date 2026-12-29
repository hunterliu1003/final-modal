/** Builds the fixture app of a platform and serves it: rendered in the browser at `/`, by the server at `/ssr`. */
import { readFile } from 'node:fs/promises'
import { createServer } from 'node:http'
import { createRequire } from 'node:module'
import path from 'node:path'
import process from 'node:process'
import { pathToFileURL } from 'node:url'

const [platform, port] = process.argv.slice(2)
/** The development builds of the frameworks, which warn, and check more. */
process.env.NODE_ENV ??= 'development'

const root = path.resolve(import.meta.dirname, 'apps', platform)
const appRequire = createRequire(path.join(root, 'package.json'))
const { build } = await import(pathToFileURL(appRequire.resolve('vite')).href)

const shared = { root, mode: process.env.NODE_ENV, logLevel: 'warn' }
await Promise.all([
  build({
    ...shared,
    build: { outDir: `dist/${port}/client`, minify: false, sourcemap: true, chunkSizeWarningLimit: Infinity, rollupOptions: { input: path.join(root, 'src/client'), output: { entryFileNames: 'client.js' } } },
  }),
  build({ ...shared, build: { outDir: `dist/${port}/server`, ssr: 'src/server', rollupOptions: { output: { entryFileNames: 'server.js' } } } }),
])
const { render } = await import(pathToFileURL(path.join(root, 'dist', port, 'server/server.js')).href)

const files = {
  '/style.css': appRequire.resolve(`@final-modal/${platform}/style.css`),
  '/fixture.css': path.join(import.meta.dirname, 'shared/fixture.css'),
}

function page({ config, html = '', body = '', server }) {
  return `<!doctype html>
<html lang="en" class="${(config.css ?? []).join(' ')}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width">
<link rel="icon" href="data:,">
<link rel="stylesheet" href="/fixture.css">
<link rel="stylesheet" href="/style.css">
</head>
<body>${body}
<div id="app"${server ? ' data-server-rendered' : ''}>${html}</div>
<script type="module" src="/client.js"></script>
</body>
</html>`
}

async function respond({ pathname, searchParams }) {
  if (pathname !== '/' && pathname !== '/ssr') {
    const type = pathname.endsWith('.css') ? 'text/css' : 'text/javascript'
    return { type, body: await readFile(files[pathname] ?? path.join(root, 'dist', port, 'client', pathname)) }
  }
  const config = JSON.parse(searchParams.get('config') ?? '{}')
  const server = pathname === '/ssr'
  return { type: 'text/html', body: page({ config, server, ...(server && await render(config)) }) }
}

createServer(async (request, response) => {
  try {
    const { type, body } = await respond(new URL(request.url, 'http://localhost'))
    response.setHeader('content-type', type)
    response.end(body)
  }
  catch (error) {
    console.error(error)
    response.statusCode = error.code === 'ENOENT' ? 404 : 500
    response.end()
  }
}).listen(Number(port), () => console.log(`${platform} on http://localhost:${port}`))
