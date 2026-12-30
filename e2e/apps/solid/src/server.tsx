import type { Config } from '../../../shared/fixture'
import { generateHydrationScript, renderToString } from '@solidjs/web'
import { createFixture } from '../../../shared/fixture'
import { App } from './App'
import { outside } from './outside'

export function render(config: Config) {
  if (config.outside)
    outside.open()
  const fixture = createFixture(config)
  return { html: renderToString(() => <App fixture={fixture} />), body: generateHydrationScript() }
}
