import type { Config } from '../../../shared/fixture'
import { StrictMode } from 'react'
import { renderToString } from 'react-dom/server'
import { createFixture } from '../../../shared/fixture'
import { App } from './App'

export function render(config: Config) {
  return { html: renderToString(<StrictMode><App fixture={createFixture(config)} /></StrictMode>) }
}
