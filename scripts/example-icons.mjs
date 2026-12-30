/**
 * Writes examples/shared/src/icons.css from Lucide: icons as masks work in every framework without a component.
 * `node scripts/example-icons.mjs <the icons folder of lucide-static> [names of further icons]`
 */
import { readFileSync, writeFileSync } from 'node:fs'
import path from 'node:path'
import process from 'node:process'

const [source] = process.argv.slice(2)
const file = path.resolve(import.meta.dirname, '../examples/shared/src/icons.css')
const names = [...readFileSync(file, 'utf8').matchAll(/^\.icon--([a-z\d-]+)/gm)].map(match => match[1])
names.push(...process.argv.slice(3))

const rules = [...new Set(names)].sort().map((name) => {
  const text = readFileSync(path.join(source, `${name}.svg`), 'utf8')
  /** Without the class, and the license, which is named once below. */
  const svg = `<svg ${text.slice(text.indexOf('xmlns='))}`
    .replace(/\s+/g, ' ')
    .replace(/> </g, '><')
    .replace(/"/g, '\'')
    .replace(/currentColor/, 'black')
    .trim()
  return `.icon--${name} { --icon: url("data:image/svg+xml,${svg.replace(/[<>#%]/g, encodeURIComponent)}"); }`
})

writeFileSync(file, `/**
 * Icons of Lucide (ISC License, Copyright (c) Lucide Icons and Contributors), some of them from Feather (MIT License,
 * Copyright (c) 2013-present Cole Bemis): https://lucide.dev/license. Decorative: the control around one needs a name.
 */
.icon {
  display: inline-block;
  flex: none;
  width: 1.25em;
  height: 1.25em;
  background: currentColor;
  mask: var(--icon) center / contain no-repeat;
  vertical-align: -.25em;
}

@media (forced-colors: active) {
  .icon { background: CanvasText; }
}

${rules.join('\n')}
`)
