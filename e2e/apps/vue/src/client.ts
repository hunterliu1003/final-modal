import { createVfm } from '@final-modal/vue'
import { createApp, createSSRApp } from 'vue'
import { createFixture, readConfig } from '../../../shared/fixture'
import App from './App.vue'

const fixture = createFixture(readConfig(location.search))
const app = document.querySelector('[data-server-rendered]') ? createSSRApp(App, { fixture }) : createApp(App, { fixture })
if (fixture.config.manager !== false)
  app.use(createVfm())
app.mount('#app')
