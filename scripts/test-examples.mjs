/**
 * The examples install the published packages, so StackBlitz can import their folder alone.
 * This builds a copy of each with the packages of this repo instead, packed the way npm gets them.
 */
import { execFileSync } from 'node:child_process'
import { cpSync, mkdirSync, mkdtempSync, readdirSync } from 'node:fs'
import { tmpdir } from 'node:os'
import path from 'node:path'
import process from 'node:process'

const root = path.resolve(import.meta.dirname, '..')
const packages = ['scroll-lock', 'vue-use-template', 'vue-final-modal']
const examples = process.argv.slice(2).length > 0 ? process.argv.slice(2) : ['vue3', 'nuxt']

function run(command, args, cwd) {
  execFileSync(command, args, { cwd, stdio: 'inherit' })
}

/** CI has just built them in its install step. */
if (!process.env.CI)
  run('pnpm', ['build'], root)

const work = mkdtempSync(path.join(tmpdir(), 'final-modal-examples-'))
const tarballs = path.join(work, 'tarballs')
mkdirSync(tarballs)
for (const name of packages)
  run('pnpm', ['pack', '--pack-destination', tarballs], path.join(root, 'packages', name))
const packed = readdirSync(tarballs).map(file => path.join(tarballs, file))

for (const name of examples) {
  const source = path.join(root, 'examples', name)
  const target = path.join(work, name)
  const files = execFileSync('git', ['ls-files', '-z'], { cwd: source, encoding: 'utf8' }).split('\0').filter(Boolean)
  for (const file of files)
    cpSync(path.join(source, file), path.join(target, file))
  run('npm', ['install', '--no-audit', '--no-fund', ...packed], target)
  run('npm', ['run', 'build'], target)
}
