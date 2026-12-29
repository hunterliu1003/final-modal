import { StrictMode } from 'react'
import { createRoot, hydrateRoot } from 'react-dom/client'
import { createFixture, readConfig } from '../../../shared/fixture'
import { App } from './App'

const container = document.getElementById('app')!
const app = <StrictMode><App fixture={createFixture(readConfig(location.search))} /></StrictMode>
if (container.hasAttribute('data-server-rendered'))
  hydrateRoot(container, app)
else
  createRoot(container).render(app)
