import type { JSX } from '@solidjs/web'
import type { ViewerImage } from './image-viewer'
import { useModalContext } from '@final-modal/solid'
import { createEffect, createMemo, For, Show } from 'solid-js'
import { onSlide, reveal, setGrip } from './image-viewer'

interface SlidesProps<Image extends ViewerImage> {
  images: Image[]
  index: number
  onIndexChange: (index: number) => void
  thumbnail: (index: number) => HTMLElement | null
  caption: (image: Image) => JSX.Element
}

/** On the page for as long as the viewer is, and so is what its effects do. */
export function Slides<Image extends ViewerImage>(props: SlidesProps<Image>) {
  const { close, status } = useModalContext()
  let strip!: HTMLDivElement

  /** While a picture is away from it, its place on the page is empty, and in sight. */
  createEffect(() => props.index, (index, before) => {
    const place = props.thumbnail(index)
    if (!place)
      return
    if (before !== undefined)
      reveal(place)
    place.style.opacity = '0'
    return () => {
      place.style.opacity = ''
    }
  })

  const leaving = createMemo(() => status() === 'closing')
  createEffect(leaving, (leaving) => {
    if (!leaving) {
      return onSlide(strip, {
        index: () => props.index,
        count: () => props.images.length,
        end: index => props.onIndexChange(index),
      })
    }
  })

  return (
    <div ref={strip} class="viewer__strip" style={{ '--index': props.index, '--count': props.images.length }} onPointerDown={setGrip}>
      <For each={props.images}>
        {(slide, i) => (
          <figure
            class="viewer__slide"
            style={{ '--width': slide.width, '--height': slide.height }}
            inert={i() !== props.index}
            onClick={event => event.target === event.currentTarget && close()}
          >
            <div class="viewer__picture" style={{ background: slide.color }}>
              <img src={slide.small} alt={slide.alt} decoding="sync" />
              <Show when={Math.abs(i() - props.index) <= 1}>
                <img src={slide.large} alt="" onLoad={event => showOnceDecoded(event.currentTarget)} />
              </Show>
            </div>
            <figcaption class="viewer__caption" tabindex="0">{props.caption(slide)}</figcaption>
          </figure>
        )}
      </For>
    </div>
  )
}

function showOnceDecoded(large: HTMLImageElement) {
  large.decode().then(() => large.style.opacity = '1', () => {})
}
