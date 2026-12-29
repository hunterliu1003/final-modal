/** Writes the version and the changelog of a release, to review in a pull request: `pnpm bump @final-modal/vue 5.1.0-beta.1`. */
import { relative } from 'node:path'
import process from 'node:process'
import release from 'release-it'
import { check, dirOf, dirsOf, tagPrefix } from './release-policy.mjs'

const [name, version] = process.argv.slice(2)

try {
  await check(name, version)
}
catch (error) {
  process.stderr.write(`${error.message}\n`)
  process.exit(1)
}

const dir = dirOf(name)
/** What a user of the package gets includes its workspace dependencies, and some of it as a copy: the stylesheet and the builds for a CDN. */
const paths = dirsOf(name).map(other => relative(dir, other) || '.')
process.chdir(dir)

await release({
  increment: version,
  ci: true,
  config: false,
  git: {
    commit: false,
    tag: false,
    push: false,
    requireCleanWorkingDir: false,
    requireUpstream: false,
    tagName: `${tagPrefix(name)}\${version}`,
    tagMatch: `${tagPrefix(name)}[0-9]*`,
  },
  npm: { publish: false },
  plugins: {
    '@release-it/conventional-changelog': {
      preset: 'angular',
      infile: 'CHANGELOG.md',
      ignoreRecommendedBump: true,
      gitRawCommitsOpts: { path: paths },
      /** Without it the section is left out when another package of the repo has a tag with the same version. */
      writerOpts: { doFlush: true },
    },
  },
})
