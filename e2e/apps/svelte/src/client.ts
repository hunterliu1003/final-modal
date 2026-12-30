import { hydrate, mount } from 'svelte'
import { createFixture, readConfig } from '../../../shared/fixture'
import App from './App.svelte'
import { outside } from './outside'

const target = document.getElementById('app')!
const fixture = createFixture(readConfig(location.search))
if (fixture.config.outside)
  outside.open()
const start = target.hasAttribute('data-server-rendered') ? hydrate : mount
start(App, { target, props: { fixture } })
