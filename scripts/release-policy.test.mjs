import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { packageFromTag, planRelease, registryUrl } from './release-policy.mjs'

const vfmRegistry = {
  distTags: { latest: '4.5.5', beta: '5.0.0-beta.6' },
  versions: ['4.5.5', '5.0.0-beta.5', '5.0.0-beta.6'],
}

describe('planRelease', () => {
  it('publishes a prerelease under its own id, never latest', () => {
    assert.deepEqual(planRelease({ name: 'vue-final-modal', version: '5.0.0-beta.7', registry: vfmRegistry }), {
      name: 'vue-final-modal',
      dir: 'packages/vue-final-modal',
      version: '5.0.0-beta.7',
      distTag: 'beta',
      prerelease: true,
      tag: 'v5.0.0-beta.7',
      githubLatest: false,
    })
  })

  it('refuses a stable release that starts a new major on latest unless the version is typed again', () => {
    assert.throws(() => planRelease({ name: 'vue-final-modal', version: '5.0.0', registry: vfmRegistry }), /confirm/)
    assert.throws(() => planRelease({ name: 'vue-final-modal', version: '5.0.0', confirm: '5.0.0-beta.7', registry: vfmRegistry }), /confirm/)
    assert.equal(planRelease({ name: 'vue-final-modal', version: '5.0.0', confirm: '5.0.0', registry: vfmRegistry }).distTag, 'latest')
  })

  it('marks only the newest stable @final-modal/vue release as the latest GitHub release', () => {
    const registry = { distTags: { latest: '5.1.0' }, versions: ['5.1.0'] }
    assert.equal(planRelease({ name: '@final-modal/vue', version: '5.1.1', registry }).githubLatest, true)
    assert.equal(planRelease({ name: '@final-modal/vue', version: '5.0.9', registry }).githubLatest, false)
    assert.equal(planRelease({ name: '@final-modal/vue', version: '5.2.0-beta.0', registry }).githubLatest, false)
    assert.equal(planRelease({ name: 'vue-final-modal', version: '5.1.1', registry }).githubLatest, false)
  })

  it('refuses a version that is already published, even when confirmed', () => {
    assert.throws(() => planRelease({ name: 'vue-final-modal', version: '5.0.0-beta.6', confirm: '5.0.0-beta.6', registry: vfmRegistry }), /already published/)
  })

  it('publishes a stable release within the current major without confirmation', () => {
    assert.deepEqual(planRelease({ name: 'vue-use-template', version: '0.4.1', registry: { distTags: { latest: '0.4.0' }, versions: ['0.4.0'] } }), {
      name: 'vue-use-template',
      dir: 'packages/vue-use-template',
      version: '0.4.1',
      distTag: 'latest',
      prerelease: false,
      tag: 'vue-use-template@0.4.1',
      githubLatest: false,
    })
  })

  it('publishes a fix for an older minor under a dist-tag of its own, and leaves latest alone', () => {
    const registry = { distTags: { latest: '5.1.0' }, versions: ['5.0.1', '5.1.0'] }
    assert.equal(planRelease({ name: 'vue-final-modal', version: '5.0.2', registry }).distTag, '5.0x')
  })

  it('refuses to move a dist-tag back unless confirmed', () => {
    const registry = { distTags: { 'latest': '5.1.0', '5.0x': '5.0.3' }, versions: ['5.0.1', '5.0.3', '5.1.0'] }
    assert.throws(() => planRelease({ name: 'vue-final-modal', version: '5.0.2', registry }), /back/)
    assert.throws(() => planRelease({ name: 'vue-final-modal', version: '5.0.0-beta.5', registry: { ...vfmRegistry, versions: [] } }), /back/)
    assert.equal(planRelease({ name: 'vue-final-modal', version: '5.0.2', confirm: '5.0.2', registry }).distTag, '5.0x')
  })

  it('needs confirmation for the first stable release of a package, also when npm put a prerelease on latest', () => {
    assert.throws(() => planRelease({ name: '@final-modal/core', version: '1.0.0', registry: { distTags: {}, versions: [] } }), /confirm/)
    const registry = { distTags: { latest: '1.0.0-beta.0', beta: '1.0.0-beta.4' }, versions: ['1.0.0-beta.0', '1.0.0-beta.4'] }
    assert.throws(() => planRelease({ name: '@final-modal/core', version: '1.0.0', registry }), /confirm/)
    assert.equal(planRelease({ name: '@final-modal/core', version: '1.0.0', confirm: '1.0.0', registry }).distTag, 'latest')
  })

  it('names the tags of a scoped package after it', () => {
    const plan = planRelease({ name: '@final-modal/core', version: '1.0.0-beta.1', registry: { distTags: {}, versions: [] } })
    assert.equal(plan.tag, '@final-modal/core@1.0.0-beta.1')
    assert.equal(plan.dir, 'packages/core')
  })

  it('refuses a prerelease id that is not a word, or that is latest', () => {
    assert.throws(() => planRelease({ name: 'vue-final-modal', version: '5.0.0-1', registry: vfmRegistry }), /prerelease id/)
    assert.throws(() => planRelease({ name: 'vue-final-modal', version: '5.0.0-latest.1', registry: vfmRegistry }), /prerelease id/)
  })

  it('refuses a version that is not plain semver', () => {
    assert.throws(() => planRelease({ name: 'vue-final-modal', version: 'v5.0.0-beta.7', registry: vfmRegistry }), /version/)
    assert.throws(() => planRelease({ name: 'vue-final-modal', version: '5.0', registry: vfmRegistry }), /version/)
  })

  it('refuses a package it does not release', () => {
    assert.throws(() => planRelease({ name: 'vue', version: '3.6.0', registry: vfmRegistry }), /package/)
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
