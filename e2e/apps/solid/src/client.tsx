import { hydrate, render } from '@solidjs/web'
import { createFixture, readConfig } from '../../../shared/fixture'
import { App } from './App'
import { outside } from './outside'

const container = document.getElementById('app')!
const fixture = createFixture(readConfig(location.search))
if (fixture.config.outside)
  outside.open()
const start = container.hasAttribute('data-server-rendered') ? hydrate : render
start(() => <App fixture={fixture} />, container)
