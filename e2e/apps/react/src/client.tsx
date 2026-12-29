import { StrictMode } from 'react'
import { createRoot, hydrateRoot } from 'react-dom/client'
import { createFixture, readConfig } from '../../../shared/fixture'
import { App } from './App'
import { outside } from './outside'

const container = document.getElementById('app')!
const fixture = createFixture(readConfig(location.search))
if (fixture.config.outside)
  outside.open()
const app = <StrictMode><App fixture={fixture} /></StrictMode>
if (container.hasAttribute('data-server-rendered'))
  hydrateRoot(container, app)
else
  createRoot(container).render(app)
