import { spawn } from 'node:child_process'
import { readFile, writeFile } from 'node:fs/promises'
import process from 'node:process'
import { setTimeout } from 'node:timers/promises'
import { fileURLToPath } from 'node:url'
import { chromium } from 'playwright'

/** The first one shows the stories of the others as well. */
const platforms = [
  { name: 'vue', title: 'Vue', port: 6006 },
  { name: 'react', title: 'React', port: 6007 },
  { name: 'svelte', title: 'Svelte', port: 6008 },
  { name: 'solid', title: 'Solid', port: 6009 },
  { name: 'angular', title: 'Angular', port: 6010 },
  { name: 'web', title: 'Custom elements', port: 6011 },
]

/** Every platform has the same ones. */
const stories = [
  'finaldialog--playground',
  'finaldialog--with-modal',
  'finalmodal--bottom-sheet',
  'finalmodal--full-screen',
  'finalmodal--in-place',
  'finalmodal--long-content',
  'finalmodal--nested',
  'finalmodal--page-in-use',
  'finalmodal--playground',
  'finalmodal--stopped',
  'usemodal--by-id',
  'usemodal--confirm',
]

const [command, ...options] = process.argv.slice(2)
const only = options[0]?.startsWith('-') ? undefined : options.shift()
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

function storybook({ name, title }, args, address) {
  const refs = address && Object.fromEntries(others.map(other => [other.name, { title: other.title, url: address(other) }]))
  const child = spawn('node_modules/.bin/storybook', args, {
    cwd: folder + name,
    stdio: 'inherit',
    env: { ...process.env, STORYBOOK_DISABLE_TELEMETRY: '1', ...(refs && { STORYBOOK_REFS: JSON.stringify(refs) }) },
  })
  children.push(child)
  return new Promise((resolve) => {
    child.on('exit', (code) => {
      if (code === 0)
        return resolve()
      console.error(`The Storybook for ${title} has stopped.`)
      process.exit(code ?? 1)
    })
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

async function rests(page, id) {
  await page.goto(`http://localhost/iframe.html?id=${id}&viewMode=story`)
  await page.waitForFunction(() => document.querySelector('.modal__title')?.checkVisibility({ opacityProperty: true })
    && !document.querySelector('[class*="-enter-"]') && !scrollY)
  return true
}

/** Opens every story in a browser. One fails when it logs an error or does not show its modal. */
async function test() {
  await build()
  const browser = await chromium.launch()
  function report(name, problems) {
    console.log([`${problems.length ? '✗' : '✓'} ${name}`, ...problems].join('\n'))
    if (problems.length)
      process.exitCode = 1
  }

  for (const { name: platform, title: platformTitle } of [host, ...others]) {
    const built = `${folder}dist/${platform}`
    const { entries } = JSON.parse(await readFile(`${built}/index.json`, 'utf8'))
    const differing = new Set(stories).symmetricDifference(new Set(Object.keys(entries)))
    if (differing.size)
      report(platformTitle, [`Not every platform has these stories: ${[...differing].join(', ')}`])

    const context = await browser.newContext()
    await context.route('http://localhost/**', route => route.fulfill({ path: built + new URL(route.request().url()).pathname }).catch(() => route.fulfill({ status: 404 })))

    for (const { id, title, name } of Object.values(entries)) {
      const problems = new Set()
      const page = await context.newPage()
      page.on('pageerror', error => problems.add(error.stack))
      /** Vue only warns of what the others log as an error. */
      page.on('console', message => (message.type() === 'error' || message.text().startsWith('[Vue warn]')) && problems.add(message.text()))

      /** Timeouts of Playwright do not end for a page that hangs. */
      if (!await Promise.race([rests(page, id), setTimeout(10_000, false, { ref: false })]))
        problems.add('Its modal does not come to rest in the window.')
      report(`${platformTitle}: ${title}/${name}`, [...problems])
    }
  }
  await browser.close()
}

await { dev, build, test }[command]()
