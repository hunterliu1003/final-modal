import { createRouter } from '@solidjs/router'
import { fileRoutes } from '@solidjs/router/fs'
import { pageRoutes } from 'virtual:file-routes'

export const Router = createRouter({
  routes: fileRoutes(pageRoutes),
  base: import.meta.env.BASE_URL,
  /** The list stays in the page, so the browser brings back its place. The router may bring back that of an earlier visit in the same tab. */
  scrollRestoration: false,
})

export const { paths } = Router
