import { appendFileSync, readFileSync } from 'node:fs'
import process from 'node:process'
import { fileURLToPath } from 'node:url'
import semver from 'semver'

/** Every package that is released from this repo, and its folder. */
const PACKAGES = {
  '@final-modal/core': 'packages/core',
  '@final-modal/scroll-lock': 'packages/scroll-lock',
  '@final-modal/vue': 'packages/vue',
  '@final-modal/react': 'packages/react',
  'vue-final-modal': 'packages/vue-final-modal',
  'vue-use-template': 'packages/vue-use-template',
  '@hunterliu/scroll-lock': 'packages/hunterliu-scroll-lock',
}

/**
 * Decides where a version is published, and refuses one that would spend a version number by mistake:
 * npm never takes a published version again, even after an unpublish.
 */
export function planRelease({ name, version, confirm, registry }) {
  const dir = dirOf(name)
  if (semver.valid(version) !== version)
    throw new Error(`${version} is not a version such as 5.0.0-beta.7`)
  if (registry.versions.includes(version))
    throw new Error(`${name}@${version} is already published`)

  const prereleaseIds = semver.prerelease(version)
  const { latest } = registry.distTags
  /** npm points latest at the first version of a new package, so until its first stable one that is a prerelease. */
  const stable = latest && !semver.prerelease(latest) ? latest : undefined
  const distTag = prereleaseIds
    ? prereleaseIds[0]
    : stable && semver.lt(version, stable) ? `${semver.major(version)}.${semver.minor(version)}x` : 'latest'
  if (prereleaseIds && (typeof distTag !== 'string' || !/^[a-z]+$/.test(distTag) || distTag === 'latest'))
    throw new Error(`The prerelease id of ${version} must be a word such as beta or rc, other than latest`)

  const current = registry.distTags[distTag]
  const reasons = []
  if (distTag === 'latest' && (!stable || semver.major(version) > semver.major(stable)))
    reasons.push(`it starts major ${semver.major(version)} on latest`)
  if (current && semver.lte(version, current))
    reasons.push(`it moves ${distTag} back from ${current}`)
  if (reasons.length > 0 && confirm !== version)
    throw new Error(`${name}@${version} needs confirm set to ${version}, since ${reasons.join(' and ')}`)

  return {
    name,
    dir,
    version,
    distTag,
    prerelease: Boolean(prereleaseIds),
    tag: `${tagPrefix(name)}${version}`,
    githubLatest: name === '@final-modal/vue' && distTag === 'latest',
  }
}

export function dirOf(name) {
  if (!Object.hasOwn(PACKAGES, name))
    throw new Error(`No package named ${name} is released from this repo`)
  return PACKAGES[name]
}

export function tagPrefix(name) {
  return name === 'vue-final-modal' ? 'v' : `${name}@`
}

export function registryUrl(name) {
  dirOf(name)
  return `https://registry.npmjs.org/${encodeURIComponent(name)}`
}

export function packageFromTag(tag) {
  for (const name of Object.keys(PACKAGES)) {
    const prefix = tagPrefix(name)
    const version = tag.slice(prefix.length)
    if (tag.startsWith(prefix) && semver.valid(version) === version)
      return { name, version }
  }
  throw new Error(`${tag} is not a release tag of this repo`)
}

async function fetchRegistry(name) {
  const response = await fetch(registryUrl(name), {
    headers: { accept: 'application/vnd.npm.install-v1+json' },
  })
  if (response.status === 404)
    return { distTags: {}, versions: [] }
  if (!response.ok)
    throw new Error(`The npm registry answered ${response.status} for ${name}`)
  const packument = await response.json()
  return { distTags: packument['dist-tags'] ?? {}, versions: Object.keys(packument.versions ?? {}) }
}

function report(plan) {
  process.stdout.write(`${plan.name}@${plan.version}: npm dist-tag ${plan.distTag}, git tag ${plan.tag}\n`)
  if (!process.env.GITHUB_OUTPUT)
    return
  const outputs = {
    dir: plan.dir,
    version: plan.version,
    dist_tag: plan.distTag,
    prerelease: plan.prerelease,
    github_latest: plan.githubLatest,
    title: `${plan.name} ${plan.version}`,
  }
  appendFileSync(process.env.GITHUB_OUTPUT, Object.entries(outputs).map(([key, value]) => `${key}=${value}\n`).join(''))
}

async function check(name, version) {
  report(planRelease({ name, version, confirm: process.env.RELEASE_CONFIRM, registry: await fetchRegistry(name) }))
}

/** Run on the tag, which has to name the version in the package.json it points at. */
async function publish(tag) {
  const { name, version } = packageFromTag(tag)
  const manifest = JSON.parse(readFileSync(`${dirOf(name)}/package.json`, 'utf8'))
  if (manifest.name !== name || manifest.version !== version)
    throw new Error(`${tag} points at ${manifest.name}@${manifest.version}`)
  await check(name, version)
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const [command, ...args] = process.argv.slice(2)
  const commands = { check, publish }
  try {
    if (!commands[command])
      throw new Error('Usage: release-policy.mjs check <package> <version> | publish <tag>')
    await commands[command](...args)
  }
  catch (error) {
    process.stderr.write(`${error.message}\n`)
    process.exitCode = 1
  }
}
