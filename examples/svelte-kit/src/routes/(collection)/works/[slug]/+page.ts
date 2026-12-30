import type { PageLoad } from './$types'
import { error } from '@sveltejs/kit'
import { artwork } from '#lib/art.ts'
import { order } from '#lib/artwork-page/demo.ts'

export const load: PageLoad = ({ params }) => {
  if (!order.includes(params.slug))
    error(404)
  return { work: artwork(params.slug) }
}
