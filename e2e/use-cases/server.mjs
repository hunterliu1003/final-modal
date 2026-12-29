/** Serves the built example app of every platform, each below its name: examples/vue/dist at /vue/. */
import { readFile } from 'node:fs/promises'
import { createServer } from 'node:http'
import path from 'node:path'
import process from 'node:process'

const examples = path.resolve(import.meta.dirname, '../../examples')
const types = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.webp': 'image/webp', '.svg': 'image/svg+xml', '.woff2': 'font/woff2' }

createServer(async (request, response) => {
  const [platform, ...file] = new URL(request.url, 'http://localhost').pathname.slice(1).split('/')
  const target = path.join(examples, platform, 'dist', file.join('/') || 'index.html')
  try {
    const body = await readFile(target)
    response.setHeader('content-type', types[path.extname(target)] ?? 'application/octet-stream')
    response.end(body)
  }
  catch {
    response.statusCode = 404
    response.end()
  }
}).listen(Number(process.argv[2]))
