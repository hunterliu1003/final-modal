/**
 * The examples install the published packages, so StackBlitz can import their folder alone.
 * This builds a copy of each with the packages of this repo instead, packed the way npm gets them.
 */
import { execFileSync } from 'node:child_process'
import { cpSync, mkdirSync, mkdtempSync, readdirSync, readFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import path from 'node:path'
import process from 'node:process'

const root = path.resolve(import.meta.dirname, '..')
const examples = process.argv.slice(2).length > 0 ? process.argv.slice(2) : readdirSync(path.join(root, 'examples'))

const readManifest = dir => JSON.parse(readFileSync(path.join(dir, 'package.json'), 'utf8'))
const packages = new Map(readdirSync(path.join(root, 'packages')).map((folder) => {
  const dir = path.join(root, 'packages', folder)
  const { name, dependencies } = readManifest(dir)
  return [name, { dir, dependencies }]
}))

function run(command, args, cwd) {
  execFileSync(command, args, { cwd, stdio: 'inherit' })
}

/** The packages of this repo it installs, and those that these depend on. */
function packagesOf({ dependencies = {} }, found = new Set()) {
  for (const name of Object.keys(dependencies)) {
    if (packages.has(name) && !found.has(name))
      packagesOf(packages.get(name), found.add(name))
  }
  return found
}

/** CI has just built them in its install step. */
if (!process.env.CI)
  run('pnpm', ['build'], root)

const work = mkdtempSync(path.join(tmpdir(), 'final-modal-examples-'))

for (const example of examples) {
  const source = path.join(root, 'examples', example)
  const target = path.join(work, example)
  const tarballs = path.join(work, `${example}-tarballs`)
  mkdirSync(tarballs)
  for (const name of packagesOf(readManifest(source)))
    run('pnpm', ['pack', '--pack-destination', tarballs], packages.get(name).dir)

  const files = execFileSync('git', ['ls-files', '-z'], { cwd: source, encoding: 'utf8' }).split('\0').filter(Boolean)
  for (const file of files)
    cpSync(path.join(source, file), path.join(target, file))
  run('npm', ['install', '--no-audit', '--no-fund', ...readdirSync(tarballs).map(file => path.join(tarballs, file))], target)
  run('npm', ['run', 'build'], target)
}
