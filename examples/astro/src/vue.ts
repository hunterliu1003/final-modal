import type { App } from 'vue'
import { createVfm } from '@final-modal/vue'

/** Every Vue island is an app of its own. They share this one. */
const vfm = createVfm()

export default (app: App) => app.use(vfm)
