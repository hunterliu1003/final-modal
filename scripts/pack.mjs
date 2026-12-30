import { execFileSync } from 'node:child_process'
import { mkdirSync, readdirSync, readFileSync } from 'node:fs'
import path from 'node:path'

const root = path.resolve(import.meta.dirname, '..')
const readManifest = dir => JSON.parse(readFileSync(path.join(dir, 'package.json'), 'utf8'))

const folders = readdirSync(path.join(root, 'packages'), { withFileTypes: true }).filter(entry => entry.isDirectory())
const packages = new Map(folders.map((folder) => {
  const dir = path.join(root, 'packages', folder.name)
  const { name, dependencies } = readManifest(dir)
  return [name, { dir, dependencies }]
}))

function packagesOf({ dependencies = {} }, found = new Set()) {
  for (const name of Object.keys(dependencies)) {
    if (packages.has(name) && !found.has(name))
      packagesOf(packages.get(name), found.add(name))
  }
  return found
}

/** Packs the packages of this repo that a project installs, and those that these depend on, the way npm gets them. */
export function packFor(project, destination) {
  mkdirSync(destination, { recursive: true })
  for (const name of packagesOf(readManifest(project)))
    execFileSync('pnpm', ['pack', '--pack-destination', destination], { cwd: packages.get(name).dir, stdio: ['ignore', 'ignore', 'inherit'] })
  return readdirSync(destination).map(file => path.join(destination, file))
}
