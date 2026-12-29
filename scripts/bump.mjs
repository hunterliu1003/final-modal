/** Writes the version and the changelog of a release, to review in a pull request: `pnpm bump @final-modal/vue 5.1.0-beta.1`. */
import process from 'node:process'
import release from 'release-it'
import { dirOf, tagPrefix } from './release-policy.mjs'

const [name, version] = process.argv.slice(2)
process.chdir(dirOf(name))

await release({
  increment: version,
  ci: true,
  config: false,
  hooks: { 'before:bump': `node ../../scripts/release-policy.mjs check ${name} ${version}` },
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
      gitRawCommitsOpts: { path: '.' },
    },
  },
})
