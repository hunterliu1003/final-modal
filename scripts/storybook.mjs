import { spawn } from 'node:child_process'
import { writeFile } from 'node:fs/promises'
import process from 'node:process'
import { setTimeout } from 'node:timers/promises'
import { fileURLToPath } from 'node:url'

/** The first one shows the stories of the others as well. */
const platforms = [
  { name: 'vue', title: 'Vue', port: 6006 },
  { name: 'react', title: 'React', port: 6007 },
]

const [command, only, ...options] = process.argv.slice(2)
const [host, ...others] = platforms.filter(({ name }) => !only || name === only)
if (!host) {
  console.error(`There is no Storybook for ${only}, only for ${platforms.map(({ name }) => name).join(', ')}.`)
  process.exit(1)
}

const folder = fileURLToPath(new URL('../storybook/', import.meta.url))
const children = []
process.on('exit', () => children.forEach(child => child.kill()))
for (const signal of ['SIGINT', 'SIGTERM'])
  process.on(signal, () => process.exit())

function storybook({ name }, args, address) {
  const refs = address && Object.fromEntries(others.map(other => [other.name, { title: other.title, url: address(other) }]))
  const child = spawn('node_modules/.bin/storybook', args, {
    cwd: folder + name,
    stdio: 'inherit',
    env: { ...process.env, STORYBOOK_DISABLE_TELEMETRY: '1', ...(refs && { STORYBOOK_REFS: JSON.stringify(refs) }) },
  })
  children.push(child)
  return new Promise((resolve) => {
    child.on('exit', code => code ? process.exit(code) : resolve())
  })
}

function serve(platform, args, address) {
  return storybook(platform, ['dev', '--port', platform.port, '--exact-port', '--no-version-updates', ...args], address)
}

async function answers({ port }) {
  while (!await fetch(`http://localhost:${port}/index.json`).then(response => response.ok, () => false))
    await setTimeout(100)
}

async function dev() {
  for (const platform of others)
    serve(platform, ['--quiet', '--loglevel', 'warn'])
  /** It asks them only once, when it starts. */
  await Promise.all(others.map(answers))
  await serve(host, options, ({ port }) => `http://localhost:${port}`)
}

async function build() {
  await storybook(host, ['build', '--output-dir', `../dist/${host.name}`], ({ name }) => `../${name}`)
  for (const platform of others)
    await storybook(platform, ['build', '--output-dir', `../dist/${platform.name}`])
  await writeFile(`${folder}dist/index.html`, `<!doctype html><meta http-equiv="refresh" content="0; url=${host.name}/">\n`)
}

await { dev, build }[command]()
