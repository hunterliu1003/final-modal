import { execFileSync } from 'node:child_process'
import { copyFileSync } from 'node:fs'
import process from 'node:process'

process.chdir(import.meta.dirname)
execFileSync('svelte-package', ['--input', 'src', '--output', 'dist'], { stdio: 'inherit' })
for (const file of ['style.css', 'style.css.d.ts'])
  copyFileSync(`../core/src/${file}`, `dist/${file}`)
