import type { Plugin } from 'vite'
import { readFileSync } from 'node:fs'
import { defineMain } from '@storybook/web-components-vite/node'
import { mergeConfig } from 'vite'
import { reloadOnChange, shared, source } from '../../shared/main.ts'

/** The stylesheet of core in the shadow roots, as tsdown.config.ts of the package puts it there. */
const stylesOfCore: Plugin = {
  name: 'styles-of-core',
  enforce: 'pre',
  transform(code, id) {
    if (id !== source('web/src/styles.ts'))
      return
    const file = source('core/src/style.css')
    this.addWatchFile(file)
    const css = readFileSync(file, 'utf8')
      .replace(/\/\*.*?\*\//gs, '')
      .replace(/\s+/g, ' ')
      .replace(/\.vfm-[a-z][\w-]*/g, '$&, ::slotted($&)')
      .replace(/\.vfm(?:--absolute|--inset|--overlay|__overlay|--prevent-none)\b/g, '$&, ::slotted([slot="overlay"])')
    return code.replace('declare const CORE_STYLES: string', () => `const CORE_STYLES = ${JSON.stringify(css)}`)
  },
}

export default defineMain({
  ...shared,
  framework: '@storybook/web-components-vite',
  viteFinal: config => mergeConfig(config, {
    plugins: [stylesOfCore, reloadOnChange],
    resolve: {
      alias: [
        { find: /^@final-modal\/core$/, replacement: source('core/src/index.ts') },
        { find: /^@final-modal\/web$/, replacement: source('web/src/index.ts') },
      ],
    },
  }),
})
