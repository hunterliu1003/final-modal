import { execFileSync } from 'node:child_process'
import { copyFileSync, readdirSync, renameSync } from 'node:fs'
import process from 'node:process'

process.chdir(import.meta.dirname)
execFileSync('svelte-package', ['--input', 'src', '--output', 'dist'], { stdio: 'inherit' })
for (const file of ['style.css', 'style.css.d.ts'])
  copyFileSync(`../core/src/${file}`, `dist/${file}`)
/** With `moduleResolution: nodenext`, TypeScript finds the types of a component only by this name. */
for (const file of readdirSync('src').filter(name => name.endsWith('.svelte')))
  renameSync(`dist/${file}.d.ts`, `dist/${file.replace(/\.svelte$/, '.d.svelte.ts')}`)
