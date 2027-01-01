import { globSync } from 'node:fs'
import path from 'node:path'
import { defineCollection, defineContentConfig, z } from '@nuxt/content'
import { site } from './site'
import { LEFT_OUT } from './sites'

const cwd = path.join(import.meta.dirname, 'content')
/** What is the same for every framework is written once, in content/shared. A page of the framework itself goes before one of the same name there. */
const folders = site === 'hub' ? ['hub'] : ['shared', site]
const leftOut = [...globSync('**/*.md', { cwd: path.join(cwd, site) }), ...LEFT_OUT[site] ?? []].map(file => `shared/${file}`)

export default defineContentConfig({
  collections: {
    docs: defineCollection({
      type: 'page',
      source: folders.map(folder => ({ cwd, include: `${folder}/**`, exclude: [`${folder}/index.md`, `${folder}/partials/**`, ...leftOut], prefix: '/' })),
      schema: z.object({
        links: z.array(z.object({ label: z.string(), icon: z.string(), to: z.string(), target: z.string().optional() })).optional(),
        /** Where to edit the page, set in modules/content. */
        source: z.string().optional(),
      }),
    }),
    landing: defineCollection({
      type: 'page',
      source: { cwd: path.join(cwd, site === 'hub' ? 'hub' : 'shared'), include: 'index.md', prefix: '/' },
    }),
  },
})
