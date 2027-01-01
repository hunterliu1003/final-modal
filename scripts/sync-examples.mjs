/**
 * StackBlitz imports the folder of one example alone, so each example has a copy of what they share.
 * `--check` only tells whether the copies are up to date.
 */
import { cpSync, existsSync, readdirSync, readFileSync, statSync } from 'node:fs'
import path from 'node:path'
import process from 'node:process'

const examples = path.resolve(import.meta.dirname, '../examples')

/** For each example, what it gets of examples/shared, and where that goes. */
const targets = {
  'astro': {
    'public': 'public',
    'src/art.ts': 'src/art.ts',
    'src/icons.css': 'src/icons.css',
    'src/theme.css': 'src/theme.css',
  },
  'vue': { public: 'public', src: 'src' },
  'react': { public: 'public', src: 'src' },
  'react-next': {
    'public': 'public',
    'src/art.ts': 'src/art.ts',
    'src/icons.css': 'src/icons.css',
    'src/theme.css': 'src/theme.css',
    'src/use-cases/artwork-page': 'src/artwork-page',
  },
  'svelte': { public: 'public', src: 'src' },
  'solid': { public: 'public', src: 'src' },
  'solid-ssr': {
    'public': 'public',
    'src/art.ts': 'src/art.ts',
    'src/fonts.css': 'src/fonts.css',
    'src/icons.css': 'src/icons.css',
    'src/theme.css': 'src/theme.css',
    'src/use-cases/artwork-page': 'src/artwork-page',
  },
  'angular': { public: 'public', src: 'src' },
  'angular-ssr': {
    'public': 'public',
    'src/art.ts': 'src/art.ts',
    'src/fonts.css': 'src/fonts.css',
    'src/icons.css': 'src/icons.css',
    'src/theme.css': 'src/theme.css',
    'src/use-cases/artwork-page': 'src/artwork-page',
  },
  'web': { public: 'public', src: 'src' },
  'svelte-kit': {
    'public': 'static',
    'src/art.ts': 'src/lib/art.ts',
    'src/fonts.css': 'src/lib/fonts.css',
    'src/icons.css': 'src/lib/icons.css',
    'src/theme.css': 'src/lib/theme.css',
    'src/use-cases/artwork-page': 'src/lib/artwork-page',
  },
  'vue-nuxt': {
    'public': 'public',
    'src/art.ts': 'app/art.ts',
    'src/fonts.css': 'app/fonts.css',
    'src/icons.css': 'app/icons.css',
    'src/theme.css': 'app/theme.css',
    'src/use-cases/artwork-page': 'app/artwork-page',
  },
  'web-astro': {
    'public': 'public',
    'src/art.ts': 'src/art.ts',
    'src/fonts.css': 'src/fonts.css',
    'src/icons.css': 'src/icons.css',
    'src/theme.css': 'src/theme.css',
    'src/use-cases/artwork-page': 'src/artwork-page',
  },
}

/** Not for an example without a router: its works have addresses. */
const ROUTED = 'use-cases/artwork-page/'

/** Texts that custom elements have in their HTML. */
const IN_HTML = new Set([
  'basics/modal-fullscreen/wall-text.ts',
  'basics/modal-long-scroll/rules.ts',
  'basics/native-dialog/hours.ts',
  'basics/playground/options.ts',
  'use-cases/responsive-modal/demo.ts',
])

/** What the examples have of their own in these folders. Everything else is a copy. */
const OWN = /\.(?:vue|tsx|svelte|svelte\.ts)$|(?:^|\/)(?:main|use[A-Z]\w*)\.ts$/

/** A component of Angular or a custom element ends like the scripts that are shared. */
const OWN_SCRIPTS = /\.(?:ts|html)$/

/** There a `demo.ts` is the component of the page, or the script of its `demo.html`, so what is in the shared one is called `data.ts`. */
function nameIn(example, file) {
  return example === 'web' || example === 'angular' ? file.replace(/\/demo\.ts$/, '/data.ts') : file
}

function filesIn(source) {
  return statSync(source).isFile()
    ? ['']
    : readdirSync(source, { recursive: true }).filter(file => statSync(path.join(source, file)).isFile() && !file.endsWith('.DS_Store'))
}

const check = process.argv.includes('--check')

function complain(text) {
  process.stderr.write(`${text}\n`)
  process.exitCode = 1
}

for (const [example, sources] of Object.entries(targets)) {
  const own = ['angular', 'web'].includes(example) ? OWN_SCRIPTS : OWN
  for (const [from, to] of Object.entries(sources)) {
    const source = path.join(examples, 'shared', from)
    const target = path.join(examples, example, to)
    const files = filesIn(source).filter(file => !file.startsWith(ROUTED) && !(example === 'web' && IN_HTML.has(file)))
    for (const file of files) {
      const original = path.join(source, file)
      const copy = path.join(target, nameIn(example, file))
      if (existsSync(copy) && readFileSync(original).equals(readFileSync(copy)))
        continue
      if (check)
        complain(`${path.relative(examples, copy)} differs from ${path.relative(examples, original)}: run node scripts/sync-examples.mjs`)
      else
        cpSync(original, copy)
    }
    for (const file of existsSync(target) ? filesIn(target) : []) {
      if (!files.includes(file) && !own.test(file))
        complain(`${path.join(example, to, file)} has no original in ${path.join('shared', from)}: delete it`)
    }
  }
}
