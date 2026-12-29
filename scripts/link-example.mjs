/** Installs an example in place with the packages of this repo, as they are built now: `node scripts/link-example.mjs vue`. */
import { execFileSync } from 'node:child_process'
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import path from 'node:path'
import process from 'node:process'
import { packFor } from './pack.mjs'

for (const name of process.argv.slice(2)) {
  const example = path.resolve(import.meta.dirname, '../examples', name)
  const tarballs = packFor(example, mkdtempSync(path.join(tmpdir(), 'final-modal-packages-')))
  execFileSync('npm', ['install', '--no-save', '--no-audit', '--no-fund', ...tarballs], { cwd: example, stdio: 'inherit' })
}
