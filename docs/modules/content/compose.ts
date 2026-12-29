import type { Platform } from '../../sites'
import { readFileSync } from 'node:fs'
import path from 'node:path'
import { site } from '../../site'
import { exampleOf } from './examples'
import { namesOf } from './names'

const CONTENT = path.resolve(import.meta.dirname, '../../content')

/**
 * What a page can write besides Markdown:
 * - `<!-- include shared/partials/props.md -->`, where `{site}` is the folder of this site
 * - `<!-- only vue react -->` or `<!-- except web -->`, up to `<!-- /only -->` or `<!-- /except -->`
 * - `$[modal]`, a name of names.ts
 * - `<!-- example confirm-modal -->`, the running example and its source
 */
export function compose(body: string): string {
  return body
    .replace(/<!-- include (\S+) -->/g, (_, file) => compose(readFileSync(path.join(CONTENT, file.replace('{site}', site)), 'utf8').trimEnd()))
    .replace(/<!-- (only|except) ([a-z ]+) -->\n?([\s\S]*?)<!-- \/\1 -->\n?/g, (_, kind, sites, text) =>
      sites.split(' ').includes(site) === (kind === 'only') ? text : '')
    .replace(/\$\[(\w+)\]/g, (_, name) => nameOf(name))
    .replace(/^<!-- example (\S+)(.*) -->$/gm, (_, name, attributes) => example(name, attributes.trim()))
}

function nameOf(name: string) {
  const names = namesOf(site as Platform)
  if (!(name in names))
    throw new Error(`${name} is not a name of modules/content/names.ts`)
  return names[name]
}

function example(name: string, attributes: string) {
  const { app, entry, isUseCase, files } = exampleOf(site as Platform, name)
  const code = files.map(({ name, short, language, code }) => [`\`\`\`\`${language} [${isUseCase ? name : short}]`, code, '````'].join('\n')).join('\n\n')
  const frame = (more = '') => `example-frame{app="${app}" name="${name}" entry="${entry}" ${attributes} ${more}}`
  return isUseCase
    ? `::${frame('bordered')}\n::\n\n::code-tree{default-value="${entry}"}\n${code}\n::`
    : `::code-preview{:ui='{"preview":"p-0 overflow-hidden"}'}\n  :::${frame()}\n  :::\n\n#code\n  :::code-group\n${code}\n  :::\n::`
}
