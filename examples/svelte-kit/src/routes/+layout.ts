import { building } from '$app/env'

export const prerender = import.meta.env.MODE === 'static'

/** Each static page is a folder with an index.html, which any host finds. Its address has no slash at the end. */
export const trailingSlash = building ? 'always' : 'never'
