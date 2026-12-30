import type { Metadata } from 'next'
import { artImage, artwork } from '@/art'
import { order } from '@/artwork-page/demo'

/** Any other address is a 404. */
export const dynamicParams = false

export function generateStaticParams() {
  return order.map(slug => ({ slug }))
}

export async function generateMetadata({ params }: PageProps<'/works/[slug]'>): Promise<Metadata> {
  const { title, artist, note, slug, width, height } = artwork((await params).slug)
  return {
    title: `${title}, ${artist}`,
    description: note,
    openGraph: { siteName: 'Atrium', url: './', title, images: { url: artImage(slug, 1400), width, height, alt: title } },
  }
}

/** The modal in the layout shows the work. A page is gone at once when the visitor goes back, and the modal still has to leave with its work. */
export default function WorkPage() {
  return null
}
