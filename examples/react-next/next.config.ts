import type { NextConfig } from 'next'
import process from 'node:process'

const { BASE_PATH, NODE_ENV } = process.env

const nextConfig: NextConfig = {
  experimental: {
    /**
     * With the styles in a file, Chrome at times draws a button in its own gray first, and fades from there.
     * In development nothing is inlined, and webpack would only look for the fonts at the wrong address.
     */
    inlineCss: NODE_ENV === 'production',
  },
  /** Also for the browser, see `src/pictureUrl.ts`. */
  env: { BASE_PATH: BASE_PATH ?? '' },
  /**
   * `BASE_PATH=/atrium npm run build:static` writes static pages for that address, each into a folder of its own, where every host finds it.
   * Without it, the app is a server.
   */
  ...BASE_PATH !== undefined && {
    output: 'export',
    distDir: 'dist',
    basePath: BASE_PATH,
    /** Next would turn the address of the list, `/atrium/`, into `/atrium`. */
    skipTrailingSlashRedirect: true,
  },
}

export default nextConfig
