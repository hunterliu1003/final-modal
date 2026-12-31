import { mkdir, rm, writeFile } from 'node:fs/promises'
import path from 'node:path'
import { pathToFileURL } from 'node:url'

/** `prerender-crawler`, the plugin of the Solid team, writes no page for a 404 and does not build below a path. This one asks the built server for the list, for a page that does not exist, and for all that they link to. */
export function staticPages() {
  return {
    name: 'static-pages',
    config: () => ({ environments: { client: { build: { outDir: 'dist' } } } }),
    async buildApp(builder) {
      const { config: { base }, environments: { client, ssr } } = builder
      await builder.build(client)
      await builder.build(ssr)

      const { handleRequest } = await import(pathToFileURL(path.resolve('dist/server/server.js')).href)
      const missing = `${base}404`
      const pages = new Set([base, missing])
      for (const page of pages) {
        const response = await handleRequest(new Request(`http://localhost${page}`), { renderMode: 'async' })
        if (response.status !== (page === missing ? 404 : 200))
          throw new Error(`${page} answers with ${response.status}`)

        const html = await response.text()
        for (const [, link] of html.matchAll(/<a [^>]*href="([^"#]+)/g)) {
          if (link.startsWith(base))
            pages.add(link)
        }

        const file = page === missing ? 'dist/404.html' : path.join('dist', page.slice(base.length), 'index.html')
        await mkdir(path.dirname(file), { recursive: true })
        await writeFile(file, html)
      }
      await rm('dist/server', { recursive: true })
    },
  }
}
