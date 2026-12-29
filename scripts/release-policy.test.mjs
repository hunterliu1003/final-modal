import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { missingDependencies, packageFromTag, planRelease, registryUrl } from './release-policy.mjs'

const vfmRegistry = {
  distTags: { latest: '5.0.1', beta: '5.1.0-beta.6', legacy: '2.4.3' },
  versions: ['2.4.3', '5.0.0', '5.0.1', '5.1.0-beta.5', '5.1.0-beta.6'],
}

describe('planRelease', () => {
  it('publishes a prerelease under its own id, never latest', () => {
    assert.deepEqual(planRelease({ name: 'vue-final-modal', version: '5.1.0-beta.7', registry: vfmRegistry }), {
      name: 'vue-final-modal',
      dir: 'packages/vue-final-modal',
      version: '5.1.0-beta.7',
      distTag: 'beta',
      published: false,
      prerelease: true,
      tag: 'v5.1.0-beta.7',
      githubLatest: false,
    })
  })

  it('refuses every stable version unless it is typed again', () => {
    for (const version of ['5.0.2', '5.1.0', '6.0.0']) {
      const release = { name: 'vue-final-modal', version, registry: vfmRegistry }
      assert.throws(() => planRelease(release), /stable version for latest/)
      assert.throws(() => planRelease({ ...release, confirm: '5.1.0-beta.6' }), /stable version for latest/)
      assert.equal(planRelease({ ...release, confirm: version }).distTag, 'latest')
    }
  })

  it('says how to confirm, before a bump and on a tag', () => {
    const release = { name: '@final-modal/core', version: '1.0.0', registry: { distTags: {}, versions: [] } }
    assert.throws(() => planRelease({ ...release, from: '1.0.0-beta.4' }), /RELEASE_CONFIRM=1\.0\.0 pnpm bump @final-modal\/core 1\.0\.0/)
    assert.throws(() => planRelease(release), /gh workflow run release\.yml --ref '@final-modal\/core@1\.0\.0' -f confirm=1\.0\.0/)
  })

  it('marks only the newest stable @final-modal/vue release as the latest GitHub release', () => {
    const registry = { distTags: { latest: '5.1.0' }, versions: ['5.1.0'] }
    const githubLatest = (name, version) => planRelease({ name, version, confirm: version, registry }).githubLatest
    assert.equal(githubLatest('@final-modal/vue', '5.1.1'), true)
    assert.equal(githubLatest('@final-modal/vue', '5.0.9'), false)
    assert.equal(githubLatest('@final-modal/vue', '5.2.0-beta.0'), false)
    assert.equal(githubLatest('vue-final-modal', '5.1.1'), false)
  })

  it('refuses to bump to a version that is already published or not higher, even when confirmed', () => {
    const bump = version => () => planRelease({ name: 'vue-final-modal', version, confirm: version, from: '5.0.1', registry: vfmRegistry })
    assert.throws(bump('5.1.0-beta.6'), /already published/)
    assert.throws(bump('5.0.1'), /already at/)
    assert.throws(bump('5.0.0-beta.0'), /already at/)
  })

  it('finds a tag whose version is on npm already, which has nothing left to confirm', () => {
    assert.equal(planRelease({ name: 'vue-final-modal', version: '5.1.0-beta.5', registry: vfmRegistry }).published, true)
    assert.equal(planRelease({ name: 'vue-final-modal', version: '5.0.1', registry: vfmRegistry }).published, true)
  })

  it('refuses a version that does not come next, as a typo would be, unless confirmed', () => {
    const bump = (from, version, confirm) => () => planRelease({ name: '@final-modal/vue', version, confirm, from, registry: { distTags: {}, versions: [] } })
    assert.throws(bump('5.0.1', '51.0.0-beta.0'), /come next after 5\.0\.1/)
    assert.throws(bump('5.1.0-beta.0', '5.1.0-beta.10'), /come next after/)
    assert.throws(bump('5.0.1', '5.2.0-beta.0'), /come next after/)
    assert.doesNotThrow(bump('5.0.1', '5.2.0-beta.0', '5.2.0-beta.0'))
    for (const [from, version] of [['5.0.1', '5.0.2-beta.0'], ['5.0.1', '5.1.0-beta.0'], ['5.0.1', '6.0.0-alpha.0'], ['5.1.0-beta.0', '5.1.0-beta.1'], ['5.1.0-beta.1', '5.1.0-rc.0']])
      assert.doesNotThrow(bump(from, version))
  })

  it('publishes a fix for an older minor under a dist-tag of its own, and leaves latest alone', () => {
    const registry = { distTags: { latest: '5.1.0' }, versions: ['5.0.1', '5.1.0'] }
    assert.equal(planRelease({ name: 'vue-final-modal', version: '5.0.2', confirm: '5.0.2', registry }).distTag, '5.0x')
  })

  it('refuses to move a dist-tag back unless confirmed', () => {
    const registry = { distTags: { 'latest': '5.1.0', '5.0x': '5.0.3' }, versions: ['5.0.1', '5.0.3', '5.1.0'] }
    assert.throws(() => planRelease({ name: 'vue-final-modal', version: '5.0.2', registry }), /back/)
    assert.throws(() => planRelease({ name: 'vue-final-modal', version: '5.1.0-beta.4', registry: vfmRegistry }), /back/)
    assert.equal(planRelease({ name: 'vue-final-modal', version: '5.0.2', confirm: '5.0.2', registry }).distTag, '5.0x')
  })

  it('puts the first stable version on latest, also when npm put a prerelease there', () => {
    const registry = { distTags: { latest: '1.0.0-beta.0', beta: '1.0.0-beta.4' }, versions: ['1.0.0-beta.0', '1.0.0-beta.4'] }
    assert.equal(planRelease({ name: '@final-modal/core', version: '1.0.0', confirm: '1.0.0', registry }).distTag, 'latest')
  })

  it('takes only alpha, beta and rc as a prerelease id, since the id becomes a dist-tag', () => {
    for (const version of ['5.1.0-1', '5.1.0-latest.1', '5.1.0-bata.0', '5.1.0-legacy.0'])
      assert.throws(() => planRelease({ name: 'vue-final-modal', version, confirm: version, registry: vfmRegistry }), /prerelease id/)
  })

  it('refuses a version that is not plain semver', () => {
    assert.throws(() => planRelease({ name: 'vue-final-modal', version: 'v5.1.0-beta.7', registry: vfmRegistry }), /version/)
    assert.throws(() => planRelease({ name: 'vue-final-modal', version: '5.1', registry: vfmRegistry }), /version/)
  })

  it('refuses a package it does not release', () => {
    assert.throws(() => planRelease({ name: 'vue', version: '3.6.0', registry: vfmRegistry }), /package/)
  })
})

describe('missingDependencies', () => {
  it('names the packages of this repo that npm does not have in the range asked for', () => {
    const registries = {
      '@final-modal/core': { versions: ['1.0.0-beta.0', '1.0.0-beta.1'] },
      '@final-modal/scroll-lock': { versions: [] },
    }
    const missing = dependencies => missingDependencies({ dependencies }, registries)
    assert.deepEqual(missing({ '@final-modal/core': '^1.0.0-beta.1', 'focus-trap': '^8.0.0' }), [])
    assert.deepEqual(missing({ '@final-modal/core': '^0.0.0' }), ['@final-modal/core@^0.0.0'])
    assert.deepEqual(missing({ '@final-modal/core': '^1.0.0-beta.2', '@final-modal/scroll-lock': '^1.0.0-beta.0' }), ['@final-modal/core@^1.0.0-beta.2', '@final-modal/scroll-lock@^1.0.0-beta.0'])
  })
})

describe('packageFromTag', () => {
  it('reads the package and version back from each tag format', () => {
    assert.deepEqual(packageFromTag('v5.0.0-beta.7'), { name: 'vue-final-modal', version: '5.0.0-beta.7' })
    assert.deepEqual(packageFromTag('vue-use-template@0.4.1'), { name: 'vue-use-template', version: '0.4.1' })
    assert.deepEqual(packageFromTag('@final-modal/scroll-lock@1.0.0-beta.1'), { name: '@final-modal/scroll-lock', version: '1.0.0-beta.1' })
    assert.deepEqual(packageFromTag('@hunterliu/scroll-lock@1.0.0-beta.1'), { name: '@hunterliu/scroll-lock', version: '1.0.0-beta.1' })
  })

  it('refuses a tag of no package it releases', () => {
    assert.throws(() => packageFromTag('foo@1.0.0'), /tag/)
  })
})

describe('registryUrl', () => {
  it('encodes the whole package name into one path segment', () => {
    assert.equal(registryUrl('@hunterliu/scroll-lock'), 'https://registry.npmjs.org/%40hunterliu%2Fscroll-lock')
  })

  it('refuses a package it does not release before building a URL', () => {
    assert.throws(() => registryUrl('@hunterliu/scroll-lock/../../x'), /package/)
  })
})
