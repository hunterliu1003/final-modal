import type { Platform, Site } from '../../sites'
import { existsSync, readFileSync, statSync } from 'node:fs'
import path from 'node:path'

const EXAMPLES = path.resolve(import.meta.dirname, '../../../examples')
const EXTENSIONS = ['', '.ts', '.tsx', '.js', '/index.ts']
const ENTRIES = ['Demo.vue', 'Demo.tsx', 'Demo.svelte', 'demo.component.ts', 'demo.ts']

/** Relative imports of scripts and styles, and the files that an Angular component names. */
const IMPORT = /(?:from|import|import\(|templateUrl:|styleUrl:)\s*['"]((?:\.{1,2}|~)\/[^'"]+)['"]/g

interface App {
  /** What the app loads by itself. The first one is the file to show. */
  roots: string[]
  /** The folder that `~` leads to. */
  home?: string
}

/** Examples that are an app of their own. */
const APPS: Record<string, App> = {
  'astro': { roots: ['src/pages/index.astro', 'src/vue.ts', 'astro.config.mjs'] },
  'vue-nuxt': {
    roots: ['app/components/WorkModal.vue', 'app/pages/index.vue', 'app/pages/index/works/[slug].vue', 'app/app.vue', 'nuxt.config.ts', 'app/theme.css'],
    home: 'app',
  },
}

/** The artwork page has an address, so it is in an app with a router. */
export const ROUTED: Partial<Record<Platform, string>> = {
  vue: 'vue-nuxt',
}

/** The apps that a site has in frames, below `/examples/`. */
export function appsOf(site: Site) {
  return (site === 'hub' ? ['astro'] : [site, ROUTED[site], 'astro']).filter(name => name !== undefined)
}

function resolveImport(from: string, specifier: string) {
  const [name] = path.relative(EXAMPLES, from).split(path.sep) as [string]
  const target = specifier.startsWith('~')
    ? path.join(EXAMPLES, name, APPS[name]!.home!, specifier.slice(2))
    : path.resolve(path.dirname(from), specifier)
  const file = EXTENSIONS.map(extension => target + extension).find(file => existsSync(file) && statSync(file).isFile())
  if (!file)
    throw new Error(`${from} imports ${specifier}, which is not there`)
  return file
}

/** The entry of an example and everything it imports from its app, in the order it is needed. */
function filesFrom(entry: string) {
  const files = [entry]
  for (const file of files) {
    for (const [, specifier] of readFileSync(file, 'utf8').matchAll(IMPORT)) {
      const imported = resolveImport(file, specifier)
      if (!files.includes(imported))
        files.push(imported)
    }
  }
  return files
}

export function appOf(name: string) {
  const app = path.join(EXAMPLES, name)
  const { roots } = APPS[name]!
  return {
    entry: roots[0]!,
    files: [...new Set(roots.flatMap(root => filesFrom(path.join(app, root))))].map(file => read(app, file)),
  }
}

function read(app: string, file: string) {
  return { name: path.relative(app, file), language: path.extname(file).slice(1), code: readFileSync(file, 'utf8').trimEnd() }
}

export function exampleOf(platform: Platform, name: string) {
  const app = path.join(EXAMPLES, platform)
  const folder = ['basics', 'use-cases'].find(folder => existsSync(path.join(app, 'src', folder, name)))
  if (!folder)
    throw new Error(`examples/${platform} has no example named ${name}`)
  const root = path.join(app, 'src', folder, name)
  const entry = ENTRIES.map(file => path.join(root, file)).find(existsSync)
  if (!entry)
    throw new Error(`examples/${platform}/src/${folder}/${name} has none of ${ENTRIES.join(', ')}`)
  /** The colors and the buttons of all examples, which the entry of the app loads. */
  const theme = path.join(app, 'src/theme.css')
  return {
    entry: path.relative(app, entry),
    isUseCase: folder === 'use-cases',
    files: [...filesFrom(entry), theme].map(file => ({
      ...read(app, file),
      short: file === theme ? 'theme.css' : path.relative(root, file),
    })),
  }
}
