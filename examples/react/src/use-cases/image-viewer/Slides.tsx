import type { CSSProperties, ReactNode, SyntheticEvent } from 'react'
import type { ViewerImage } from './image-viewer'
import { useModalContext } from '@final-modal/react'
import { useEffectEvent, useLayoutEffect, useRef } from 'react'
import { onSlide, setGrip } from './image-viewer'

interface SlidesProps<Image extends ViewerImage> {
  images: Image[]
  index: number
  onIndexChange: (index: number) => void
  thumbnail: (index: number) => HTMLElement | null
  caption: (image: Image) => ReactNode
}

/** On the page for as long as the viewer is, and so is what its effects do. */
export function Slides<Image extends ViewerImage>({ images, index, onIndexChange, thumbnail, caption }: SlidesProps<Image>) {
  const { close, status } = useModalContext()
  const strip = useRef<HTMLDivElement>(null)

  /** While a picture is away from it, its place on the page is empty. */
  useLayoutEffect(() => {
    const place = thumbnail(index)
    if (!place)
      return
    place.style.opacity = '0'
    return () => {
      place.style.opacity = ''
    }
  }, [thumbnail, index])

  const leaving = status === 'closing'
  const getIndex = useEffectEvent(() => index)
  const getCount = useEffectEvent(() => images.length)
  const show = useEffectEvent(onIndexChange)
  useLayoutEffect(() => {
    if (!leaving)
      return onSlide(strip.current!, { index: getIndex, count: getCount, end: show })
  }, [leaving])

  return (
    <div
      ref={strip}
      className="viewer__strip"
      style={{ '--index': index, '--count': images.length } as CSSProperties}
      onPointerDown={setGrip}
    >
      {images.map((slide, i) => (
        <figure
          key={slide.large}
          className="viewer__slide"
          style={{ '--width': slide.width, '--height': slide.height } as CSSProperties}
          inert={i !== index}
          onClick={event => event.target === event.currentTarget && close()}
        >
          <div className="viewer__picture" style={{ background: slide.color }}>
            <img src={slide.small} alt={slide.alt} decoding="sync" />
            {Math.abs(i - index) <= 1 && <img src={slide.large} alt="" onLoad={showOnceDecoded} />}
          </div>
          <figcaption className="viewer__caption" tabIndex={0}>{caption(slide)}</figcaption>
        </figure>
      ))}
    </div>
  )
}

function showOnceDecoded({ currentTarget: large }: SyntheticEvent<HTMLImageElement>) {
  large.decode().then(() => large.style.opacity = '1', () => {})
}
