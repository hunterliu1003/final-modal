/** Builds an example with the packages of this repo, for the docs to embed: `node scripts/build-examples.mjs vue`. */
import { execFileSync } from 'node:child_process'
import path from 'node:path'
import process from 'node:process'

const root = path.resolve(import.meta.dirname, '..')

for (const name of process.argv.slice(2)) {
  const example = path.join(root, 'examples', name)
  execFileSync(process.execPath, [path.join(import.meta.dirname, 'link-example.mjs'), name], { stdio: 'inherit' })
  const outDir = path.join(root, 'docs/public/examples', name)
  const build = name === 'astro'
    ? ['astro', 'build', '--base', `/examples/${name}/`, '--outDir', outDir]
    : ['vite', 'build', '--outDir', outDir, '--emptyOutDir']
  execFileSync('npx', build, { cwd: example, stdio: 'inherit' })
}
