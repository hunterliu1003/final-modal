import type { Platform, Site } from '../../sites'
import { existsSync, readFileSync, statSync } from 'node:fs'
import path from 'node:path'

const EXAMPLES = path.resolve(import.meta.dirname, '../../../examples')
const EXTENSIONS = ['', '.ts', '.tsx', '.js', '/index.ts']
/** The file that an example starts with. */
const ENTRIES: Record<Platform, string> = { vue: 'Demo.vue', react: 'Demo.tsx', svelte: 'Demo.svelte', solid: 'Demo.tsx', angular: 'demo.ts', web: 'demo.html' }

/** Imports of what is in the app, and the files that an Angular component names. SvelteKit generates `$types`. */
const IMPORT = /(?:from|import|import\(|templateUrl:|styleUrl:)\s*['"]((?:\.{1,2}|~|@|#lib)\/(?!\$types)[^'"?]+)(?:\?raw)?['"]/g

/** They say nothing about modals. */
const NOT_SHOWN = /\/(?:fonts|icons)\.css$/

interface App {
  /** What the app loads by itself. The first one is the file to show. */
  roots: string[]
  /** How the imports begin that do not start from the file, and the folder that they mean. */
  alias?: [string, string]
}

/** Examples that are an app of their own. */
const APPS: Record<string, App> = {
  'astro': { roots: ['src/pages/index.astro', 'src/vue.ts', 'astro.config.mjs'] },
  'vue-nuxt': {
    roots: ['app/components/WorkModal.vue', 'app/pages/index.vue', 'app/pages/index/works/[slug].vue', 'app/app.vue', 'nuxt.config.ts', 'app/theme.css'],
    alias: ['~', 'app'],
  },
  'react-next': {
    roots: ['src/components/WorkModal.tsx', 'src/app/(collection)/layout.tsx', 'src/app/(collection)/works/[slug]/page.tsx', 'src/app/(collection)/page.tsx', 'src/app/layout.tsx'],
    alias: ['@', 'src'],
  },
  'svelte-kit': {
    roots: ['src/routes/(collection)/WorkModal.svelte', 'src/routes/(collection)/+layout.svelte', 'src/routes/(collection)/works/[slug]/+page.ts', 'src/routes/(collection)/works/[slug]/+page.svelte', 'src/routes/(collection)/+page.svelte', 'src/routes/+layout.svelte', 'src/routes/+layout.ts', 'src/routes/+error.svelte', 'src/app.d.ts', 'vite.config.ts'],
    alias: ['#lib', 'src/lib'],
  },
  'solid-ssr': { roots: ['src/components/WorkModal.tsx', 'src/routes/(collection).tsx', 'src/routes/(collection)/works/[slug].tsx', 'src/routes/(collection)/index.tsx', 'src/routes/[...404].tsx', 'src/App.tsx', 'src/Document.tsx', 'vite.config.ts'] },
  'angular-ssr': { roots: ['src/work-modal.ts', 'src/collection.ts', 'src/app.routes.ts', 'src/head.ts', 'src/not-found.ts', 'src/app.ts', 'src/app.config.ts', 'src/app.routes.server.ts', 'src/app.config.server.ts', 'src/theme.css'] },
  'web-astro': { roots: ['src/components/WorkModal.astro', 'src/pages/works/[slug].astro', 'src/pages/index.astro', 'src/pages/404.astro', 'astro.config.mjs'] },
}

/** The artwork page has an address, so it is in an app with a router. */
export const ROUTED: Partial<Record<Platform, string>> = {
  vue: 'vue-nuxt',
  react: 'react-next',
  svelte: 'svelte-kit',
  solid: 'solid-ssr',
  angular: 'angular-ssr',
  web: 'web-astro',
}

/** The apps that a site has in frames, below `/examples/`. */
export function appsOf(site: Site) {
  return (site === 'hub' ? ['astro'] : [site, ROUTED[site], 'astro']).filter(name => name !== undefined)
}

function resolveImport(from: string, specifier: string) {
  const [name] = path.relative(EXAMPLES, from).split(path.sep) as [string]
  const [alias, folder] = APPS[name]?.alias ?? []
  const target = alias && specifier.startsWith(alias)
    ? path.join(EXAMPLES, name, folder!, specifier.slice(alias.length))
    : path.resolve(path.dirname(from), specifier)
  const file = EXTENSIONS.map(extension => target + extension).find(file => existsSync(file) && statSync(file).isFile())
  if (!file)
    throw new Error(`${from} imports ${specifier}, which is not there`)
  return file
}

/** The entry of an example and everything it imports from its app, in the order it is needed. */
function filesFrom(entry: string) {
  const files = entry.endsWith('.html') ? [entry, entry.replace('.html', '.ts')] : [entry]
  for (const file of files) {
    for (const [, specifier] of readFileSync(file, 'utf8').matchAll(IMPORT)) {
      const imported = resolveImport(file, specifier)
      if (!files.includes(imported))
        files.push(imported)
    }
  }
  return files.filter(file => !NOT_SHOWN.test(file))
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

function entryOf(platform: Platform, name: string) {
  return ['basics', 'use-cases'].map(folder => path.join(EXAMPLES, platform, 'src', folder, name, ENTRIES[platform])).find(existsSync)
}

export function hasExample(platform: Platform, name: string) {
  return name === 'artwork-page' ? platform in ROUTED : !!entryOf(platform, name)
}

export function exampleOf(platform: Platform, name: string) {
  const app = path.join(EXAMPLES, platform)
  const entry = entryOf(platform, name)
  if (!entry)
    throw new Error(`examples/${platform} has no ${ENTRIES[platform]} of ${name}`)
  const root = path.dirname(entry)
  /** The colors and the buttons of all examples, which the entry of the app loads. */
  const theme = path.join(app, 'src/theme.css')
  return {
    entry: path.relative(app, entry),
    isUseCase: path.basename(path.dirname(root)) === 'use-cases',
    files: [...filesFrom(entry), theme].map(file => ({
      ...read(app, file),
      short: file === theme ? 'theme.css' : path.relative(root, file),
    })),
  }
}
