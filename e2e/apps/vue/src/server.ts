import type { Config } from '../../../shared/fixture'
import { createVfm } from '@final-modal/vue'
import { createSSRApp } from 'vue'
import { renderToString } from 'vue/server-renderer'
import { createFixture } from '../../../shared/fixture'
import App from './App.vue'
import { outside } from './outside'

export async function render(config: Config) {
  if (config.outside)
    outside.open()
  const context: { teleports?: Record<string, string> } = {}
  const html = await renderToString(createSSRApp(App, { fixture: createFixture(config) }).use(createVfm()), context)
  return { html, body: context.teleports?.body }
}
