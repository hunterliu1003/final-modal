import type { Artwork } from '../art'
import { createEffect, createMemo, createSignal, Show } from 'solid-js'
import { artwork } from '../art'
import { neighbors, order } from '../artwork-page/demo'
import { paths } from '../router'
import { pictureUrl } from '../urls'
import '../artwork-page/work.css'

export function Work(props: { work: Artwork }) {
  const previous = () => artwork(neighbors(props.work.slug).previous)
  const next = () => artwork(neighbors(props.work.slug).next)

  /** Which way the visitor went from the last work to this one. */
  const step = createMemo<{ slug: string, direction?: 'previous' | 'next' }>((last) => {
    const { slug } = props.work
    return { slug, direction: last && (neighbors(last.slug).next === slug ? 'next' : 'previous') }
  })

  let article!: HTMLElement
  /** Not at first: a visitor may have scrolled before the script was there. */
  createEffect(() => props.work, () => {
    article.parentElement!.scrollTo(0, 0)
  }, { defer: true })

  /** Empty again with the next work. */
  const [copied, setCopied] = createSignal<string>(() => props.work && '')

  async function copyLink() {
    setCopied('')
    try {
      await navigator.clipboard.writeText(location.href)
      setCopied('Copied')
    }
    catch {
      setCopied('Could not copy')
    }
  }

  return (
    <article
      ref={article}
      tabindex="-1"
      class="work"
      data-direction={step().direction}
      style={{ '--color': props.work.color, '--ratio': `${props.work.width} / ${props.work.height}` }}
    >
      <p class="work__room">
        <i class="icon icon--map-pin" />
        {props.work.room}
      </p>
      <Show when={props.work} keyed>
        {work => (
          <div class="work__view">
            <div class="work__wall">
              <img
                class="work__picture"
                src={pictureUrl(work.slug, 1400)}
                style={{ 'background-image': `url(${pictureUrl(work.slug)})` }}
                width={work.width}
                height={work.height}
                alt={work.title}
                fetchpriority="high"
              />
            </div>
            <div class="work__label">
              <h2 id="work-title" class="work-title">{work.title}</h2>
              <p class="work__artist">
                {work.artist}
                <br />
                <span class="muted">{work.date}</span>
              </p>
              <p class="work__note">{work.note}</p>
              <dl class="work__facts">
                <dt class="muted">Medium</dt>
                <dd>{work.medium}</dd>
                <dt class="muted">Size</dt>
                <dd>{work.size}</dd>
              </dl>
            </div>
          </div>
        )}
      </Show>
      <nav class="work__bar" aria-label="Works">
        <a href={paths.works(previous().slug)} replace noscroll rel="prev" class="icon-button" aria-label={`Previous: ${previous().title}`} aria-keyshortcuts="ArrowLeft">
          <i class="icon icon--arrow-left" />
        </a>
        <p class="work__place muted" role="status">
          <span class="visually-hidden">{`${props.work.title}, `}</span>
          {`${order.indexOf(props.work.slug) + 1} of ${order.length}`}
        </p>
        <a href={paths.works(next().slug)} replace noscroll rel="next" class="icon-button" aria-label={`Next: ${next().title}`} aria-keyshortcuts="ArrowRight">
          <i class="icon icon--arrow-right" />
        </a>
        <button type="button" class="button" onClick={copyLink}>
          <i class={['icon', copied() === 'Copied' ? 'icon--check' : 'icon--link']} />
          {copied() || 'Copy link'}
        </button>
        <span class="visually-hidden" role="status">{copied()}</span>
      </nav>
    </article>
  )
}
