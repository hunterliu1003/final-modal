import type { Site } from '../../sites'
import { readdirSync } from 'node:fs'
import path from 'node:path'
import { SITES } from '../../sites'

const CONTENT = path.resolve(import.meta.dirname, '../../content')

function pathsIn(folder: string) {
  return readdirSync(path.join(CONTENT, folder), { recursive: true, encoding: 'utf8' })
    .filter(file => file.endsWith('.md') && !file.startsWith('partials/'))
    .map(file => `/${file.slice(0, -3).split(path.sep).map(part => part.replace(/^\d+\./, '')).join('/').replace(/\/?index$/, '')}`)
}

/** The paths of each site, for a link to the page of another framework. */
export function pagesOfSites() {
  const sites = Object.keys(SITES) as Site[]
  return Object.fromEntries(sites.map(site => [site, [...new Set([...pathsIn(site), ...(site === 'hub' ? [] : pathsIn('shared'))])]]))
}
