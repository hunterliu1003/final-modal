import type { Platform } from '../../sites'
import { existsSync, readFileSync, statSync } from 'node:fs'
import path from 'node:path'

const EXAMPLES = path.resolve(import.meta.dirname, '../../../examples')
const EXTENSIONS = ['', '.ts', '.tsx', '.js', '/index.ts']
const ENTRIES = ['Demo.vue', 'Demo.tsx', 'Demo.svelte', 'demo.component.ts', 'demo.ts']

/** Relative imports of scripts and styles, and the files that an Angular component names. */
const IMPORT = /(?:from|import|import\(|templateUrl:|styleUrl:)\s*['"](\.{1,2}\/[^'"]+)['"]/g

function resolveImport(from: string, specifier: string) {
  const target = path.resolve(path.dirname(from), specifier)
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
    app: platform,
    entry: path.relative(app, entry),
    isUseCase: folder === 'use-cases',
    files: [...filesFrom(entry), theme].map(file => ({
      name: path.relative(app, file),
      short: file === theme ? 'theme.css' : path.relative(root, file),
      language: path.extname(file).slice(1),
      code: readFileSync(file, 'utf8').trimEnd(),
    })),
  }
}
