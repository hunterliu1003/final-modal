/** One page with every framework on it. Each has a bundle of its own with a core of its own, like islands and micro frontends. */
import { execFile } from 'node:child_process'
import { readFile } from 'node:fs/promises'
import { createServer } from 'node:http'
import { createRequire } from 'node:module'
import path from 'node:path'
import process from 'node:process'
import { promisify } from 'node:util'
import { bundle } from '../vite.mjs'

const [port, ...platforms] = process.argv.slice(2)
process.env.NODE_ENV ??= 'development'

const rootOf = platform => path.resolve(import.meta.dirname, '../apps', platform)
const styleOf = platform => createRequire(path.join(rootOf(platform), 'package.json')).resolve(`@final-modal/${platform}/style.css`)

async function buildIsland(platform) {
  const root = rootOf(platform)
  const outDir = path.join(root, 'dist/mixed')
  if (platform === 'angular') {
    await promisify(execFile)(process.execPath, [path.join(root, 'node_modules/@angular/cli/bin/ng.js'), 'run', 'app:island', '--output-path', outDir], { cwd: root })
    return path.join(outDir, 'browser/main.js')
  }
  await bundle({ root, mode: process.env.NODE_ENV, build: { outDir, rollupOptions: { input: path.join(root, 'src/island'), output: { entryFileNames: 'island.js' } } } })
  return path.join(outDir, 'island.js')
}

const files = {
  /** The one of the custom elements is another one. */
  '/style.css': styleOf('vue'),
  '/web.css': styleOf('web'),
  ...Object.fromEntries(await Promise.all(platforms.map(async platform => [`/${platform}.js`, await buildIsland(platform)]))),
}

const page = `<!doctype html>
<html lang="en">
<meta charset="utf-8">
<title>Several frameworks</title>
<link rel="icon" href="data:,">
<link rel="stylesheet" href="/style.css">
<link rel="stylesheet" href="/web.css">
<style>
  body { height: 3000px }
  ::-webkit-scrollbar { width: 15px }
  button { display: block }
  .center { display: flex; align-items: center; justify-content: center }
  .box { width: 200px; background: white }
</style>
<nav>${platforms.flatMap(platform => [platform, `${platform}-dialog`]).map(name => `<button onclick="window.dispatchEvent(new CustomEvent('ask', { detail: '${name}' }))">${name}</button>`).join('')}</nav>
${platforms.map(platform => `<div id="${platform}"></div><script type="module" src="/${platform}.js"></script>`).join('\n')}
</html>`

createServer(async ({ url }, response) => {
  if (url === '/') {
    response.setHeader('content-type', 'text/html')
    response.end(page)
  }
  else if (url in files) {
    response.setHeader('content-type', url.endsWith('.css') ? 'text/css' : 'text/javascript')
    response.end(await readFile(files[url]))
  }
  else {
    response.statusCode = 404
    response.end()
  }
}).listen(Number(port), () => console.log(`All of them on http://localhost:${port}`))
