import type { Metadata } from 'next'
import type { Artwork } from '@/art'
import Link from 'next/link'
import { artwork } from '@/art'
import { order, walk } from '@/artwork-page/demo'
import { WorkModal } from '@/components/WorkModal'
import { pictureUrl } from '@/pictureUrl'
import '@/artwork-page/demo.css'

/** The address of the page that is shown, without the query, which campaigns add. */
export const metadata: Metadata = {
  alternates: { canonical: './' },
  openGraph: { siteName: 'Atrium', url: './' },
}

/** The files have 640 and 1400 pixels at their longer side. */
function sources({ slug, width, height }: Artwork) {
  const small = Math.round(640 * width / Math.max(width, height))
  return `${pictureUrl(slug)} ${small}w, ${pictureUrl(slug, 1400)} ${width}w`
}

/** The list is a layout and no page: it stays while the modal opens and closes over it. */
export default function CollectionLayout({ children }: LayoutProps<'/'>) {
  return (
    <div className="collection">
      <header className="collection__name">Atrium</header>
      <main>
        <div className="collection__title">
          <h1>The collection</h1>
          <p>Paintings, prints, a tapestry and one small blue hippopotamus. Open a work to stand in front of it, or send its link to someone who should.</p>
        </div>
        {walk.map(({ wing, text, works }) => (
          <section key={wing} className="wing">
            <header>
              <h2>{wing}</h2>
              <p className="muted">{text}</p>
            </header>
            <ul className="wing__works">
              {works.map(artwork).map(work => (
                <li key={work.slug} id={work.slug}>
                  <Link href={`/works/${work.slug}`} scroll={false} className="hanging">
                    <img
                      srcSet={sources(work)}
                      sizes="auto, (min-width: 48rem) 60vw, 90vw"
                      src={pictureUrl(work.slug)}
                      width={work.width}
                      height={work.height}
                      style={{ background: work.color }}
                      loading={work.slug === order[0] ? 'eager' : 'lazy'}
                      alt=""
                    />
                    <span className="work-title">{work.title}</span>
                    <span className="muted">{`${work.artist}, ${work.date}`}</span>
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        ))}
      </main>
      <footer className="collection__credit muted">
        Atrium is made up, its works are not. They belong to The Metropolitan Museum of Art, which shares these pictures under CC0.
      </footer>
      <WorkModal />
      {children}
    </div>
  )
}
