import type { ModalLifecycleProps } from '@final-modal/solid'
import type { JSX } from '@solidjs/web'
import type { ViewerImage } from './image-viewer'
import { FinalModal } from '@final-modal/solid'
import { omit } from 'solid-js'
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
  children: (image: Image) => JSX.Element
}

export function ImageViewer<Image extends ViewerImage>(props: ImageViewerProps<Image>) {
  const rest = omit(props, 'images', 'index', 'onIndexChange', 'thumbnail', 'children')
  const image = () => props.images[props.index]

  function show(next: number) {
    if (!props.images[next])
      return
    props.onIndexChange(next)
    /** A caption that had the focus is inert now, and keys would go nowhere. */
    document.activeElement?.closest('.viewer__strip')?.parentElement?.focus()
  }

  function onKeyDown(event: KeyboardEvent) {
    if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey)
      return
    if (event.key === 'ArrowLeft')
      show(props.index - 1)
    else if (event.key === 'ArrowRight')
      show(props.index + 1)
  }

  async function flyTo(direction: 'in' | 'out', content: HTMLElement) {
    const picture = content.querySelector<HTMLElement>('.viewer__slide:not([inert]) .viewer__picture')
    const place = props.thumbnail(props.index)
    if (!picture || !place)
      return
    /** It can be out of sight again: turning a phone moves everything. */
    if (direction === 'out')
      reveal(place)
    await fly(picture, place, direction)
  }

  return (
    <FinalModal
      {...rest}
      class="viewer"
      overlayClass="viewer__backdrop"
      contentClass="viewer__content"
      overlayTransition="viewer-backdrop"
      contentTransition={{
        name: 'viewer',
        onEnter: content => flyTo('in', content),
        onLeave: content => flyTo('out', content),
      }}
      swipeToClose="down"
      focusTrap={{ preventScroll: true, setReturnFocus: previous => props.thumbnail(props.index) ?? previous }}
      aria-label={image()?.title}
      style={{ '--color': image()?.color }}
      onKeyDown={onKeyDown}
      onDragStart={event => event.preventDefault()}
    >
      {({ close }) => (
        <>
          <div class="viewer__bar">
            <button type="button" class="icon-button" aria-label="Previous" aria-disabled={props.index === 0 ? 'true' : 'false'} onClick={() => show(props.index - 1)}>
              <i class="icon icon--chevron-left" />
            </button>
            <p role="status">
              <span class="visually-hidden">{image() && `${image()!.title}, `}</span>
              {`${props.index + 1} of ${props.images.length}`}
            </p>
            <button type="button" class="icon-button" aria-label="Next" aria-disabled={props.index === props.images.length - 1 ? 'true' : 'false'} onClick={() => show(props.index + 1)}>
              <i class="icon icon--chevron-right" />
            </button>
            <button type="button" class="icon-button" aria-label="Close" onClick={close}>
              <i class="icon icon--x" />
            </button>
          </div>
          <Slides images={props.images} index={props.index} onIndexChange={show} thumbnail={props.thumbnail} caption={props.children} />
        </>
      )}
    </FinalModal>
  )
}
