import { define } from '@final-modal/web'
import { definePreview } from '@storybook/web-components-vite'
import { shared } from '../../shared/preview'

/** Not `@final-modal/web/define`: the build leaves its source out, because `sideEffects` of the package only has the one in `dist`. */
define()

export default definePreview(shared)
