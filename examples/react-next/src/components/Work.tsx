import type { CSSProperties } from 'react'
import type { Artwork } from '@/art'
import Link from 'next/link'
import { useLayoutEffect, useRef, useState } from 'react'
import { artwork } from '@/art'
import { neighbors, order } from '@/artwork-page/demo'
import { pictureUrl } from '@/pictureUrl'
import '@/artwork-page/work.css'

export function Work({ work }: { work: Artwork }) {
  const { slug, title, width, height } = work
  const previous = artwork(neighbors(slug).previous)
  const next = artwork(neighbors(slug).next)

  const article = useRef<HTMLElement>(null)
  const [last, setLast] = useState(slug)
  const [direction, setDirection] = useState<'previous' | 'next'>()
  const [copied, setCopied] = useState('')

  if (slug !== last) {
    setLast(slug)
    setDirection(neighbors(last).next === slug ? 'next' : 'previous')
    setCopied('')
  }

  /** Not at first: a visitor may have scrolled before the script was there. */
  useLayoutEffect(() => {
    if (direction)
      article.current?.parentElement?.scrollTo(0, 0)
  }, [slug, direction])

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
    <article ref={article} tabIndex={-1} className="work" data-direction={direction} style={{ '--color': work.color, '--ratio': `${width} / ${height}` } as CSSProperties}>
      <p className="work__room">
        <i className="icon icon--map-pin" />
        {work.room}
      </p>
      <div key={slug} className="work__view">
        <div className="work__wall">
          <img
            className="work__picture"
            src={pictureUrl(slug, 1400)}
            style={{ backgroundImage: `url(${pictureUrl(slug)})` }}
            width={width}
            height={height}
            alt={title}
            fetchPriority="high"
          />
        </div>
        <div className="work__label">
          <h2 id="work-title" className="work-title">{title}</h2>
          <p className="work__artist">
            {work.artist}
            <br />
            <span className="muted">{work.date}</span>
          </p>
          <p className="work__note">{work.note}</p>
          <dl className="work__facts">
            <dt className="muted">Medium</dt>
            <dd>{work.medium}</dd>
            <dt className="muted">Size</dt>
            <dd>{work.size}</dd>
          </dl>
        </div>
      </div>
      <nav className="work__bar" aria-label="Works">
        <Link href={`/works/${previous.slug}`} replace scroll={false} rel="prev" className="icon-button" aria-label={`Previous: ${previous.title}`} aria-keyshortcuts="ArrowLeft">
          <i className="icon icon--arrow-left" />
        </Link>
        <p className="work__place muted" role="status">
          <span className="visually-hidden">{`${title}, `}</span>
          {`${order.indexOf(slug) + 1} of ${order.length}`}
        </p>
        <Link href={`/works/${next.slug}`} replace scroll={false} rel="next" className="icon-button" aria-label={`Next: ${next.title}`} aria-keyshortcuts="ArrowRight">
          <i className="icon icon--arrow-right" />
        </Link>
        <button type="button" className="button" onClick={copyLink}>
          <i className={`icon ${copied === 'Copied' ? 'icon--check' : 'icon--link'}`} />
          {copied || 'Copy link'}
        </button>
        <span className="visually-hidden" role="status">{copied}</span>
      </nav>
    </article>
  )
}
