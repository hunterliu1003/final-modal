import type { BootstrapContext } from '@angular/platform-browser'
import { bootstrapApplication } from '@angular/platform-browser'
import { App } from './app'
import { config } from './app.config.server'

export default (context: BootstrapContext) => bootstrapApplication(App, config, context)
