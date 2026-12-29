import type { Config } from '../../../shared/fixture'
import { StrictMode } from 'react'
import { renderToString } from 'react-dom/server'
import { createFixture } from '../../../shared/fixture'
import { App } from './App'
import { outside } from './outside'

export function render(config: Config) {
  if (config.outside)
    outside.open()
  return { html: renderToString(<StrictMode><App fixture={createFixture(config)} /></StrictMode>) }
}
