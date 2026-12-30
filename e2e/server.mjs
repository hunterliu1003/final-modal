/**
 * Builds the fixture app of a platform and serves it: rendered in the browser at `/`, by the server at `/ssr`.
 * `node server.mjs <platform> <port> [<package>@<version>…]`, with these packages in place of what the app has.
 */
import { execFileSync } from 'node:child_process'
import { copyFileSync, existsSync, mkdirSync, writeFileSync } from 'node:fs'
import { readFile } from 'node:fs/promises'
import { createServer } from 'node:http'
import { createRequire } from 'node:module'
import path from 'node:path'
import process from 'node:process'
import { pathToFileURL } from 'node:url'

const [platform, port, ...packages] = process.argv.slice(2)
/** The development builds of the frameworks, which warn, and check more. */
process.env.NODE_ENV ??= 'development'

const app = path.resolve(import.meta.dirname, 'apps', platform)
const root = packages.length > 0 ? install() : app
const ownBuild = path.join(app, 'build.mjs')
const { default: buildApp } = await import(existsSync(ownBuild) ? pathToFileURL(ownBuild).href : './vite.mjs')
/** `client` is the folder of client.js. `render(config, document)` gives the `html` for the app and for the `body`, or the whole `document`. */
const { client, render } = await buildApp({ app, root, outDir: path.join(root, 'dist', port), mode: process.env.NODE_ENV })

/** In a folder inside the app, which finds everything else in the `node_modules` around it. The workspace stays as it is. */
function install() {
  const folder = path.join(app, 'dist', packages[0])
  mkdirSync(folder, { recursive: true })
  writeFileSync(path.join(folder, 'package.json'), '{ "private": true, "type": "module" }')
  copyFileSync(path.join(app, 'vite.config.ts'), path.join(folder, 'vite.config.ts'))
  execFileSync('npm', ['install', '--no-audit', '--no-fund', ...packages], { cwd: folder, stdio: 'inherit' })
  return folder
}

const files = {
  '/style.css': createRequire(path.join(root, 'package.json')).resolve(`@final-modal/${platform}/style.css`),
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
    return { type, body: await readFile(files[pathname] ?? path.join(client, pathname)) }
  }
  const config = JSON.parse(searchParams.get('config') ?? '{}')
  if (pathname === '/')
    return { type: 'text/html', body: page({ config }) }
  const { document, ...parts } = await render(config, page({ config, server: true }))
  return { type: 'text/html', body: document ?? page({ config, server: true, ...parts }) }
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
