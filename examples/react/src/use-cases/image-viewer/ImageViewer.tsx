import type { ModalLifecycleProps } from '@final-modal/react'
import type { CSSProperties, KeyboardEvent, ReactNode } from 'react'
import type { ViewerImage } from './image-viewer'
import { FinalModal } from '@final-modal/react'
import { fly, reveal } from './image-viewer'
import { Slides } from './Slides'
import './image-viewer.css'

interface ImageViewerProps<Image extends ViewerImage> extends ModalLifecycleProps {
  images: Image[]
  index: number
  onIndexChange: (index: number) => void
  /** What an image grows out of and shrinks back into: an element that shows the whole image, and can have the focus. */
  thumbnail: (index: number) => HTMLElement | null
  /** The caption of an image. */
  children: (image: Image) => ReactNode
}

export function ImageViewer<Image extends ViewerImage>({ images, index, onIndexChange, thumbnail, children, ...props }: ImageViewerProps<Image>) {
  const image = images[index]

  function show(next: number) {
    if (!images[next])
      return
    onIndexChange(next)
    const place = thumbnail(next)
    if (place)
      reveal(place)
    /** A caption that had the focus is inert now, and keys would go nowhere. */
    document.activeElement?.closest('.viewer__strip')?.parentElement?.focus()
  }

  function onKeyDown(event: KeyboardEvent) {
    if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey)
      return
    if (event.key === 'ArrowLeft')
      show(index - 1)
    else if (event.key === 'ArrowRight')
      show(index + 1)
  }

  async function flyTo(direction: 'in' | 'out', content: HTMLElement) {
    const picture = content.querySelector<HTMLElement>('.viewer__slide:not([inert]) .viewer__picture')
    const place = thumbnail(index)
    if (!picture || !place)
      return
    /** It can be out of sight again: turning a phone moves everything. */
    if (direction === 'out')
      reveal(place)
    await fly(picture, place, direction)
  }

  return (
    <FinalModal
      {...props}
      className="viewer"
      overlayClassName="viewer__backdrop"
      contentClassName="viewer__content"
      overlayTransition="viewer-backdrop"
      contentTransition={{
        name: 'viewer',
        onEnter: content => flyTo('in', content),
        onLeave: content => flyTo('out', content),
      }}
      swipeToClose="down"
      focusTrap={{ preventScroll: true, setReturnFocus: previous => thumbnail(index) ?? previous }}
      aria-label={image?.title}
      style={{ '--color': image?.color } as CSSProperties}
      onKeyDown={onKeyDown}
      onDragStart={event => event.preventDefault()}
    >
      {({ close }) => (
        <>
          <div className="viewer__bar">
            <button type="button" className="icon-button" aria-label="Previous" aria-disabled={index === 0} onClick={() => show(index - 1)}>
              <i className="icon icon--chevron-left" />
            </button>
            <p role="status">
              <span className="visually-hidden">{image && `${image.title}, `}</span>
              {`${index + 1} of ${images.length}`}
            </p>
            <button type="button" className="icon-button" aria-label="Next" aria-disabled={index === images.length - 1} onClick={() => show(index + 1)}>
              <i className="icon icon--chevron-right" />
            </button>
            <button type="button" className="icon-button" aria-label="Close" onClick={close}>
              <i className="icon icon--x" />
            </button>
          </div>
          <Slides images={images} index={index} onIndexChange={show} thumbnail={thumbnail} caption={children} />
        </>
      )}
    </FinalModal>
  )
}
