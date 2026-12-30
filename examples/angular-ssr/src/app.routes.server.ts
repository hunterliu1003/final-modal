import type { ServerRoute } from '@angular/ssr'
import { RenderMode } from '@angular/ssr'
import { order } from './artwork-page/demo'

export const serverRoutes: ServerRoute[] = [
  { path: '', renderMode: RenderMode.Prerender },
  { path: 'works/:slug', renderMode: RenderMode.Prerender, getPrerenderParams: async () => order.map(slug => ({ slug })) },
  /** A host of static files shows this one for all that is not there. */
  { path: '**', renderMode: RenderMode.Prerender, getPrerenderParams: async () => [{ '**': '404' }] },
]
