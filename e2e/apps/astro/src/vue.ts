import type { App } from 'vue'
import { createVfm } from '@final-modal/vue'

const vfm = createVfm()

export default (app: App) => app.use(vfm)
