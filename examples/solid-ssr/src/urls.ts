import { artImage } from './art'

/** Canonical links and Open Graph images have to be absolute. Set it to where your site is. */
export const siteUrl = 'https://atrium.example'

/** Vite puts the base path in front of an address that is written into the tag, but not of one that is put together. */
export function pictureUrl(slug: string, size?: 640 | 1400) {
  return import.meta.env.BASE_URL + artImage(slug, size)
}
