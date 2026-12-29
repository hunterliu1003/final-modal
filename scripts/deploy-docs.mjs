import { spawnSync } from 'node:child_process'
import path from 'node:path'
import process from 'node:process'
import { SITES } from '../docs/sites.ts'

/**
 * Builds docs sites and puts each on its own Vercel project, `final-modal-<site>`:
 * `node scripts/deploy-docs.mjs [site…] [options of the Vercel CLI]`, all of them when none is named.
 */
const cwd = path.join(import.meta.dirname, '../docs')
const args = process.argv.slice(2)
const named = args.filter(arg => Object.hasOwn(SITES, arg))
const vercelOptions = ['--scope', 'hunter-lius-projects', ...args.filter(arg => !named.includes(arg))]

function run(command, options, env) {
  const { status } = spawnSync(command, options, { cwd, stdio: 'inherit', env: { ...process.env, ...env } })
  if (status !== 0)
    process.exit(status ?? 1)
}

for (const site of named.length > 0 ? named : Object.keys(SITES)) {
  run('pnpm', ['generate'], { FM_SITE: site, NITRO_PRESET: 'vercel-static' })
  run('vercel', ['link', '--yes', '--project', `final-modal-${site}`, ...vercelOptions])
  run('vercel', ['deploy', '--prebuilt', '--archive=tgz', '--prod', '--yes', ...vercelOptions])
}
