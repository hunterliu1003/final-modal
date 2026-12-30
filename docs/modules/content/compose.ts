import type { Platform } from '../../sites'
import { readFileSync } from 'node:fs'
import path from 'node:path'
import { site } from '../../site'
import { IN_PROGRESS, SITES } from '../../sites'
import { appOf, exampleOf, hasExample, ROUTED } from './examples'
import { namesOf } from './names'

const CONTENT = path.resolve(import.meta.dirname, '../../content')

/**
 * What a page can write besides Markdown:
 * - `<!-- include shared/partials/props.md -->`, where `{site}` is the folder of this site
 * - `<!-- only vue react -->` or `<!-- except web -->`, up to `<!-- /only -->` or `<!-- /except -->`, around lines or around words. One of them can be inside of the other
 * - `$[modal]`, a name of names.ts
 * - `<!-- example confirm-modal -->`, the running example and its source
 * - `<!-- app astro -->`, the same for an example that is an app of its own
 */
export function compose(body: string): string {
  return leaveOut(body)
    .replace(/<!-- include (\S+) -->/g, (_, file) => compose(readFileSync(path.join(CONTENT, file.replace('{site}', site)), 'utf8').trimEnd()))
    .replace(/\$\[(\w+)\]/g, (_, name) => nameOf(name))
    .replace(/^<!-- example (\S+)((?: \S+)*) -->$/gm, (_, name, attributes) => example(name, attributes.trim()))
    .replace(/^<!-- app (\S+)((?: \S+)*) -->$/gm, (_, name, attributes) => app(name, attributes.trim()))
}

function leaveOut(text: string): string {
  const left = text
    .replace(/^<!-- (only|except) ([a-z ]+) -->\n([\s\S]*?)^<!-- \/\1 -->\n?/gm, (_, kind, sites, lines) => isFor(kind, sites) ? leaveOut(lines) : '')
    .replace(/<!-- (only|except) ([a-z ]+) -->(.*?)<!-- \/\1 -->/g, (_, kind, sites, words) => isFor(kind, sites) ? leaveOut(words) : '')
  const marker = left.match(/<!-- \/?(?:only|except)\b.*?-->/)
  if (marker)
    throw new Error(`${marker[0]} has no counterpart in: ${left.slice(0, 200)}`)
  return left
}

function isFor(kind: string, sites: string) {
  return sites.split(' ').includes(site) === (kind === 'only')
}

function nameOf(name: string) {
  const names = namesOf(site as Platform)
  if (!(name in names))
    throw new Error(`${name} is not a name of modules/content/names.ts`)
  return names[name]
}

interface File {
  name: string
  language: string
  code: string
}

function codeOf(files: File[]) {
  return files.map(({ name, language, code }) => [`\`\`\`\`${language} [${name}]`, code, '````'].join('\n')).join('\n\n')
}

function withTree(frame: string, entry: string, files: File[]) {
  return `::${frame}\n::\n\n::code-tree{default-value="${entry}"}\n${codeOf(files)}\n::`
}

function app(name: string, attributes: string) {
  const { entry, files } = appOf(name)
  return withTree(`example-frame{app="${name}" entry="${entry}" ${attributes} bordered}`, entry, files)
}

function example(name: string, attributes: string) {
  const platform = site as Platform
  if (IN_PROGRESS.includes(platform) && !hasExample(platform, name))
    return `::note\nThis one is still being written for ${SITES[platform].framework}. Meanwhile you can [try it with React](${SITES.react.url}/use-cases/${name}).\n::`
  if (name === 'artwork-page')
    return app(ROUTED[platform]!, `title="The example artwork page, running" ${attributes}`)
  const { entry, isUseCase, files } = exampleOf(platform, name)
  const frame = `example-frame{app="${site}" name="${name}" entry="${entry}" ${attributes}`
  if (isUseCase)
    return withTree(`${frame} bordered}`, entry, files)
  const code = codeOf(files.map(({ short, ...file }) => ({ ...file, name: short })))
  return `::code-preview{:ui='{"preview":"p-0 overflow-hidden"}'}\n  :::${frame}}\n  :::\n\n#code\n  :::code-group\n${code}\n  :::\n::`
}
