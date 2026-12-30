import type { ApplicationConfig } from '@angular/core'
import { provideBrowserGlobalErrorListeners } from '@angular/core'
import { provideClientHydration } from '@angular/platform-browser'
import { provideRouter, TitleStrategy } from '@angular/router'
import { routes } from './app.routes'
import { Head } from './head'

export const appConfig: ApplicationConfig = {
  providers: [
    provideBrowserGlobalErrorListeners(),
    provideClientHydration(),
    provideRouter(routes),
    { provide: TitleStrategy, useClass: Head },
  ],
}
