/** Writes the `package-lock.json` of an example with what is on npm now, which StackBlitz and a copy of the folder then install: `node scripts/lock-examples.mjs vue`. */
import { execFileSync } from 'node:child_process'
import { copyFileSync, mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import path from 'node:path'
import process from 'node:process'

for (const name of process.argv.slice(2)) {
  const example = path.resolve(import.meta.dirname, '../examples', name)
  /** Next to a `node_modules`, npm would lock what is in there, and only for this system. */
  const work = mkdtempSync(path.join(tmpdir(), `final-modal-lock-${name}-`))
  copyFileSync(path.join(example, 'package.json'), path.join(work, 'package.json'))
  /** To lock a package that bundles others, npm 12 fetches it by its address, and has to be told that it may. */
  execFileSync('npm', ['install', '--package-lock-only', '--ignore-scripts', '--allow-remote=all', '--no-audit', '--no-fund'], { cwd: work, stdio: 'inherit' })
  copyFileSync(path.join(work, 'package-lock.json'), path.join(example, 'package-lock.json'))
}
