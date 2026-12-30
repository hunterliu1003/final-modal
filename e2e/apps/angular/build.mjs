import { execFile } from 'node:child_process'
import { writeFile } from 'node:fs/promises'
import path from 'node:path'
import process from 'node:process'
import { pathToFileURL } from 'node:url'
import { promisify } from 'node:util'
/** Node takes the libraries as they are on npm, where their last compile step is left to a build or, with this, to the runtime. */
import '@angular/compiler'

const run = promisify(execFile)

/** Without the server build of the CLI, which takes `@angular/ssr` and a router: what runs in Node loads Angular from there. */
export default async function buildApp({ root, outDir, mode }) {
  const ng = path.join(root, 'node_modules/@angular/cli/bin/ng.js')
  const build = (target, name) => run(process.execPath, [ng, 'run', target, '--output-path', path.join(outDir, name)], { cwd: root })
  await Promise.all([build(`app:client:${mode}`, 'client'), build('app:server', 'server')])

  const client = path.join(outDir, 'client/browser')
  await writeFile(path.join(client, 'client.js'), `import './main.js'\n`)
  const { render } = await import(pathToFileURL(path.join(outDir, 'server/browser/main.js')).href)
  return { client, render }
}
