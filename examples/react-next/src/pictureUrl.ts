import { artImage } from './art'

/** Next puts the base path in front of links, but not of pictures. */
export function pictureUrl(slug: string, size?: 640 | 1400) {
  return `${process.env.BASE_PATH}/${artImage(slug, size)}`
}
