import type { Config } from '../../../shared/fixture'
import { createFixture } from '../../../shared/fixture'
import { pageHtml } from './html'
import { outside } from './outside'

export function render(config: Config) {
  if (config.outside)
    outside.open()
  return { html: pageHtml(createFixture(config)) }
}
