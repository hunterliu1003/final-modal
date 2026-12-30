/** Serves the built example apps, each below its name, the way a static host does: examples/vue/dist at /vue/. */
import { readFile } from 'node:fs/promises'
import { createServer } from 'node:http'
import path from 'node:path'
import process from 'node:process'

const examples = path.resolve(import.meta.dirname, '../../examples')
const types = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.txt': 'text/plain', '.webp': 'image/webp', '.svg': 'image/svg+xml', '.woff2': 'font/woff2' }

createServer(async (request, response) => {
  const [app, ...route] = new URL(request.url, 'http://localhost').pathname.slice(1).split('/')
  const root = path.join(examples, app, 'dist')
  const wanted = path.join(root, ...route)

  async function send(file) {
    const body = await readFile(file)
    response.setHeader('content-type', types[path.extname(file)] ?? 'application/octet-stream')
    response.end(body)
  }

  try {
    await send(path.extname(wanted) ? wanted : path.join(wanted, 'index.html'))
  }
  catch {
    response.statusCode = 404
    await send(path.join(root, '404.html')).catch(() => response.end())
  }
}).listen(Number(process.argv[2]))
