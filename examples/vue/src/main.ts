import { createVfm } from '@final-modal/vue'
import { createApp } from 'vue'
import App from './App.vue'
import '@final-modal/vue/style.css'
import '@fontsource-variable/hanken-grotesk'
import '@fontsource-variable/newsreader/standard-italic.css'
import './theme.css'
import './icons.css'

createApp(App).use(createVfm()).mount('#app')
