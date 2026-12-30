import { inject, provideAppInitializer } from '@angular/core'
import { bootstrapApplication, provideClientHydration } from '@angular/platform-browser'
import { createFixture, readConfig } from '../../../shared/fixture'
import { App, Outside } from './app'
import { FIXTURE } from './fixture'

const fixture = createFixture(readConfig(location.search))

bootstrapApplication(App, {
  providers: [
    { provide: FIXTURE, useValue: fixture },
    document.querySelector('[data-server-rendered]') ? provideClientHydration() : [],
    provideAppInitializer(() => {
      if (fixture.config.outside)
        void inject(Outside).modal.open()
    }),
  ],
})
