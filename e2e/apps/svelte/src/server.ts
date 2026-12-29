import type { Config } from '../../../shared/fixture'
import { render as renderApp } from 'svelte/server'
import { createFixture } from '../../../shared/fixture'
import App from './App.svelte'
import { outside } from './outside'

export function render(config: Config) {
  if (config.outside)
    outside.open()
  const { body } = renderApp(App, { props: { fixture: createFixture(config) } })
  return { html: body }
}
