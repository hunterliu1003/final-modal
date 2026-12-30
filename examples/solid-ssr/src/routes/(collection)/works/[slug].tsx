import type { RouteDefinition, RouteProps } from '@solidjs/router'
import { Meta, Title } from '@solidjs/meta'
import { artwork } from '../../../art'
import { order } from '../../../artwork-page/demo'
import { pictureUrl, siteUrl } from '../../../urls'

/** Any other address is a 404. */
export const route = { matchFilters: { slug: order } } satisfies RouteDefinition

/** The modal in the layout shows the work. A page is gone at once when the visitor goes back, and the modal still has to leave with its work. */
export default function WorkPage(props: RouteProps<'/works/:slug'>) {
  const work = () => artwork(props.params.slug)

  return (
    <>
      <Title>{`${work().title}, ${work().artist} · Atrium`}</Title>
      <Meta name="description" content={work().note} />
      <Meta property="og:title" content={work().title} />
      <Meta property="og:image" content={siteUrl + pictureUrl(work().slug, 1400)} />
      <Meta property="og:image:width" content={`${work().width}`} />
      <Meta property="og:image:height" content={`${work().height}`} />
      <Meta property="og:image:alt" content={work().title} />
    </>
  )
}
