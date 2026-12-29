import { createVfm } from '@final-modal/vue'
import { definePreview, setup } from '@storybook/vue3-vite'
import { shared } from '../../shared/preview'

setup(app => void app.use(createVfm()))

export default definePreview(shared)
