import { createVfm } from '@final-modal/vue'
import { createApp } from 'vue'
import Island from './Island.vue'

createApp(Island).use(createVfm()).mount('#vue')
