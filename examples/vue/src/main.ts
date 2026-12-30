import { createVfm } from '@final-modal/vue'
import { createApp } from 'vue'
import App from './App.vue'
import '@final-modal/vue/style.css'
import './fonts.css'
import './theme.css'
import './icons.css'

createApp(App).use(createVfm()).mount('#app')
