import type { RouteSectionProps } from '@solidjs/router'
import type { Artwork } from '../art'
import { Link, Meta } from '@solidjs/meta'
import { For } from 'solid-js'
import { artwork } from '../art'
import { order, walk } from '../artwork-page/demo'
import { WorkModal } from '../components/WorkModal'
import { paths } from '../router'
import { pictureUrl, siteUrl } from '../urls'
import '../artwork-page/demo.css'

/** The files have 640 and 1400 pixels at their longer side. */
function sources({ slug, width, height }: Artwork) {
  const small = Math.round(640 * width / Math.max(width, height))
  return `${pictureUrl(slug)} ${small}w, ${pictureUrl(slug, 1400)} ${width}w`
}

/** The list is a layout and no page: it stays while the modal opens and closes over it. */
export default function CollectionLayout(props: RouteSectionProps) {
  /** Without the query, which campaigns add, and without the slash at the end, which some hosts add. */
  const canonical = () => siteUrl + props.location.pathname.replace(/\/$/, '')

  return (
    <>
      <Link rel="canonical" href={canonical()} />
      <Meta property="og:url" content={canonical()} />
      <Meta property="og:site_name" content="Atrium" />
      <Meta name="twitter:card" content="summary_large_image" />

      {/** Before the list, which it covers: without JavaScript, Tab goes to what comes first. */}
      <WorkModal />
      <div class="collection">
        <header class="collection__name">Atrium</header>
        <main>
          <div class="collection__title">
            <h1>The collection</h1>
            <p>Paintings, prints, a tapestry and one small blue hippopotamus. Open a work to stand in front of it, or send its link to someone who should.</p>
          </div>
          <For each={walk}>
            {({ wing, text, works }) => (
              <section class="wing">
                <header>
                  <h2>{wing}</h2>
                  <p class="muted">{text}</p>
                </header>
                <ul class="wing__works">
                  <For each={works.map(artwork)}>
                    {work => (
                      <li id={work.slug}>
                        <a href={paths.works(work.slug)} noscroll class="hanging">
                          <img
                            srcset={sources(work)}
                            sizes="auto, (min-width: 48rem) 60vw, 90vw"
                            src={pictureUrl(work.slug)}
                            width={work.width}
                            height={work.height}
                            style={{ background: work.color }}
                            loading={work.slug === order[0] ? 'eager' : 'lazy'}
                            alt=""
                          />
                          <span class="work-title">{work.title}</span>
                          <span class="muted">{`${work.artist}, ${work.date}`}</span>
                        </a>
                      </li>
                    )}
                  </For>
                </ul>
              </section>
            )}
          </For>
        </main>
        <footer class="collection__credit muted">
          Atrium is made up, its works are not. They belong to The Metropolitan Museum of Art, which shares these pictures under CC0.
        </footer>
      </div>
      {props.children}
    </>
  )
}
