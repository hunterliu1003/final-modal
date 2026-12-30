/**
 * The examples install the published packages, so StackBlitz can import their folder alone.
 * This builds a copy of each with the packages of this repo instead. A copy, so that nothing resolves from the workspace.
 */
import { execFileSync } from 'node:child_process'
import { cpSync, mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import path from 'node:path'
import process from 'node:process'
import { packFor } from './pack.mjs'

const root = path.resolve(import.meta.dirname, '..')
const work = mkdtempSync(path.join(tmpdir(), 'final-modal-examples-'))

for (const example of process.argv.slice(2)) {
  const source = path.join(root, 'examples', example)
  const target = path.join(work, example)
  const files = execFileSync('git', ['ls-files', '-z'], { cwd: source, encoding: 'utf8' }).split('\0').filter(Boolean)
  for (const file of files)
    cpSync(path.join(source, file), path.join(target, file))

  const run = (...args) => execFileSync('npm', args, { cwd: target, stdio: 'inherit' })
  run('install', '--no-audit', '--no-fund', ...packFor(source, path.join(work, `${example}-packages`)))
  /** Nuxt builds without it. */
  run('run', 'typecheck', '--if-present')
  run('run', 'build')
}
