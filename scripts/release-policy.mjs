import { appendFileSync, readFileSync } from 'node:fs'
import process from 'node:process'
import { fileURLToPath } from 'node:url'
import semver from 'semver'

const ROOT = fileURLToPath(new URL('..', import.meta.url))

/** Every package that is released from this repo, and its folder. */
const PACKAGES = {
  '@final-modal/core': 'packages/core',
  '@final-modal/scroll-lock': 'packages/scroll-lock',
  '@final-modal/vue': 'packages/vue',
  '@final-modal/react': 'packages/react',
  '@final-modal/svelte': 'packages/svelte',
  '@final-modal/solid': 'packages/solid',
  '@final-modal/angular': 'packages/angular',
  '@final-modal/web': 'packages/web',
  'vue-final-modal': 'packages/vue-final-modal',
  'vue-use-template': 'packages/vue-use-template',
  '@hunterliu/scroll-lock': 'packages/hunterliu-scroll-lock',
}

const PRERELEASE_IDS = ['alpha', 'beta', 'rc']

/**
 * Decides where a version is published, and refuses one that would spend a version number by mistake:
 * npm never takes a published version again, even after an unpublish.
 * `from` is the version that a bump starts at; on a tag there is none.
 */
export function planRelease({ name, version, from, confirm, registry }) {
  const dir = dirOf(name)
  if (semver.valid(version) !== version)
    throw new Error(`${version} is not a version such as 5.0.0-beta.7`)
  if (from && semver.lte(version, from))
    throw new Error(`${name} is already at ${from}`)

  const published = registry.versions.includes(version)
  if (from && published)
    throw new Error(`${name}@${version} is already published`)

  const prereleaseIds = semver.prerelease(version)
  if (prereleaseIds && !PRERELEASE_IDS.includes(prereleaseIds[0]))
    throw new Error(`The prerelease id of ${version} is none of ${PRERELEASE_IDS.join(', ')}`)

  const { latest } = registry.distTags
  /** npm points latest at the first version of a new package, so until its first stable one that is a prerelease. */
  const olderThanLatest = latest && !semver.prerelease(latest) && semver.lt(version, latest)
  const distTag = prereleaseIds
    ? prereleaseIds[0]
    : olderThanLatest ? `${semver.major(version)}.${semver.minor(version)}x` : 'latest'
  const tag = `${tagPrefix(name)}${version}`

  const current = registry.distTags[distTag]
  const reasons = []
  if (!prereleaseIds)
    reasons.push(`it is a stable version for ${distTag}`)
  if (from && !isNext(version, from))
    reasons.push(`it does not come next after ${from}`)
  if (current && semver.lte(version, current))
    reasons.push(`it moves ${distTag} back from ${current}`)
  if (!published && reasons.length > 0 && confirm !== version) {
    const command = from
      ? `RELEASE_CONFIRM=${version} pnpm bump ${name} ${version}`
      : `gh workflow run release.yml --ref '${tag}' -f confirm=${version}`
    throw new Error(`${name}@${version} has to be confirmed, since ${reasons.join(' and ')}:\n  ${command}`)
  }

  return {
    name,
    dir,
    version,
    distTag,
    published,
    prerelease: Boolean(prereleaseIds),
    tag,
    githubLatest: name === '@final-modal/vue' && distTag === 'latest',
  }
}

function isNext(version, from) {
  const [id] = semver.prerelease(version) ?? []
  const releases = id ? ['prerelease', 'prepatch', 'preminor', 'premajor'] : ['patch', 'minor', 'major']
  return releases.some(release => semver.inc(from, release, id) === version)
}

/** The packages of this repo that a packed one asks for in a version that nobody can install. */
export function missingDependencies({ dependencies = {} }, registries) {
  return Object.entries(dependencies)
    .filter(([name, range]) => Object.hasOwn(registries, name) && !semver.maxSatisfying(registries[name].versions, range))
    .map(([name, range]) => `${name}@${range}`)
}

/** The folders of the packages of this repo that come with a package, its own first. */
export function dirsOf(name) {
  const dependencies = Object.keys(readManifest(name).dependencies ?? {}).filter(isOurs)
  return [...new Set([dirOf(name), ...dependencies.flatMap(dirsOf)])]
}

function isOurs(name) {
  return Object.hasOwn(PACKAGES, name)
}

function readManifest(name) {
  return JSON.parse(readFileSync(`${ROOT}/${dirOf(name)}/package.json`, 'utf8'))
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
    published: plan.published,
    prerelease: plan.prerelease,
    github_latest: plan.githubLatest,
    title: `${plan.name} ${plan.version}`,
  }
  appendFileSync(process.env.GITHUB_OUTPUT, Object.entries(outputs).map(([key, value]) => `${key}=${value}\n`).join(''))
}

/** Run before a bump, on the package.json that still has the version before. */
export async function check(name, version) {
  const manifest = readManifest(name)
  report(planRelease({
    name,
    version,
    from: manifest.version,
    confirm: process.env.RELEASE_CONFIRM,
    registry: await fetchRegistry(name),
  }))
  for (const dependency of Object.keys(manifest.dependencies ?? {}).filter(isOurs)) {
    const { version } = readManifest(dependency)
    if (!(await fetchRegistry(dependency)).versions.includes(version))
      process.stdout.write(`${dependency}@${version} is not on npm yet, and has to be released first\n`)
  }
}

/** Run on the tag, which has to name the version in the package.json it points at. */
async function publish(tag) {
  const { name, version } = packageFromTag(tag)
  const manifest = readManifest(name)
  if (manifest.name !== name || manifest.version !== version)
    throw new Error(`${tag} points at ${manifest.name}@${manifest.version}`)
  if (!readFileSync(`${ROOT}/${dirOf(name)}/CHANGELOG.md`, 'utf8').includes(`[${version}]`))
    throw new Error(`The changelog of ${name} says nothing about ${version}`)
  report(planRelease({ name, version, confirm: process.env.RELEASE_CONFIRM, registry: await fetchRegistry(name) }))
}

/** Run on the package.json of the tarball, in which pnpm has turned the workspace: ranges into versions. */
async function packed(path) {
  const manifest = JSON.parse(readFileSync(path, 'utf8'))
  const names = Object.keys(manifest.dependencies ?? {}).filter(isOurs)
  const registries = Object.fromEntries(await Promise.all(names.map(async name => [name, await fetchRegistry(name)])))
  const missing = missingDependencies(manifest, registries)
  if (missing.length > 0)
    throw new Error(`${manifest.name}@${manifest.version} cannot be installed, since npm does not have ${missing.join(' and ')}`)
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const [command, ...args] = process.argv.slice(2)
  const commands = { publish, packed }
  try {
    if (!commands[command])
      throw new Error('Usage: release-policy.mjs publish <tag> | packed <package.json>')
    await commands[command](...args)
  }
  catch (error) {
    process.stderr.write(`${error.message}\n`)
    process.exitCode = 1
  }
}
