import type { AssetPath } from '$app/types'
import { asset } from '$app/paths'
import { artImage } from './art.ts'

/** Canonical links and Open Graph images have to be absolute. Set it to where your site is. */
export const siteUrl = 'https://atrium.example'

/** SvelteKit knows each file in `static` by its name, but not a name that is put together. */
export function pictureUrl(slug: string, size?: 640 | 1400) {
  return asset(artImage(slug, size) as AssetPath)
}
