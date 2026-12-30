import type { BootstrapContext } from '@angular/platform-browser'
import type { Config } from '../../../shared/fixture'
import { inject, provideAppInitializer } from '@angular/core'
import { bootstrapApplication, provideClientHydration } from '@angular/platform-browser'
import { provideServerRendering, renderApplication } from '@angular/platform-server'
import { createFixture } from '../../../shared/fixture'
import { App, Outside } from './app'
import { FIXTURE } from './fixture'

export async function render(config: Config, document: string) {
  const bootstrap = (context: BootstrapContext) => bootstrapApplication(App, {
    providers: [
      provideServerRendering(),
      provideClientHydration(),
      { provide: FIXTURE, useValue: createFixture(config) },
      provideAppInitializer(() => {
        if (config.outside)
          void inject(Outside).modal.open()
      }),
    ],
  }, context)
  return { document: await renderApplication(bootstrap, { document, url: '/' }) }
}
