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
  'vue': { public: 'public', src: 'src' },
  'react': { public: 'public', src: 'src' },
  'svelte': { public: 'public', src: 'src' },
  'solid': { public: 'public', src: 'src' },
  'angular': { public: 'public', src: 'src' },
  'web': { public: 'public', src: 'src' },
  'vue-nuxt': {
    'public': 'public',
    'src/art.ts': 'app/art.ts',
    'src/icons.css': 'app/icons.css',
    'src/theme.css': 'app/theme.css',
    'src/use-cases/artwork-page': 'app/artwork-page',
  },
}

function filesIn(source) {
  return statSync(source).isFile()
    ? ['']
    : readdirSync(source, { recursive: true }).filter(file => statSync(path.join(source, file)).isFile() && !file.endsWith('.DS_Store'))
}

const check = process.argv.includes('--check')
for (const [example, sources] of Object.entries(targets)) {
  for (const [from, to] of Object.entries(sources)) {
    const source = path.join(examples, 'shared', from)
    for (const file of filesIn(source)) {
      const original = path.join(source, file)
      const copy = path.join(examples, example, to, file)
      if (existsSync(copy) && readFileSync(original).equals(readFileSync(copy)))
        continue
      if (!check) {
        cpSync(original, copy)
        continue
      }
      process.stderr.write(`${path.relative(examples, copy)} differs from ${path.relative(examples, original)}: run node scripts/sync-examples.mjs\n`)
      process.exitCode = 1
    }
  }
}
