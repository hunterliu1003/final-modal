<script setup lang="ts" generic="Image extends ViewerImage">
import type { TransitionProps } from 'vue'
import type { ViewerImage } from './image-viewer'
import { VueFinalModal } from '@final-modal/vue'
import { computed, onBeforeUnmount, ref, useTemplateRef, watch, watchEffect } from 'vue'
import { fly, onSlide, reveal, setGrip } from './image-viewer'
import './image-viewer.css'

const { images, thumbnail } = defineProps<{
  images: Image[]
  /** What an image grows out of and shrinks back into: an element that shows the whole image, and can have the focus. */
  thumbnail: (index: number) => HTMLElement | null
}>()

defineSlots<{ default: (props: { image: Image }) => unknown }>()

const index = defineModel<number>('index', { required: true })
const image = computed(() => images[index.value])
const strip = useTemplateRef('strip')

function show(next: number) {
  if (!images[next])
    return
  index.value = next
  /** A caption that had the focus is inert now, and keys would go nowhere. */
  if (strip.value!.contains(document.activeElement))
    strip.value!.parentElement!.focus()
}

function onKeydown(event: KeyboardEvent) {
  if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey)
    return
  if (event.key === 'ArrowLeft')
    show(index.value - 1)
  else if (event.key === 'ArrowRight')
    show(index.value + 1)
}

/** While a picture is away from it, its place on the page is empty, and in sight. */
const away = ref(false)
watchEffect((onCleanup) => {
  const place = away.value && thumbnail(index.value)
  if (!place)
    return
  place.style.opacity = '0'
  onCleanup(() => place.style.opacity = '')
})
function showPlace() {
  const place = away.value && thumbnail(index.value)
  if (place)
    reveal(place)
}
watch(index, showPlace)

let stopSliding = () => {}
onBeforeUnmount(() => stopSliding())

function flyTo(direction: 'in' | 'out', done: () => void) {
  const picture = strip.value!.children[index.value]?.firstElementChild
  const place = thumbnail(index.value)
  picture && place ? fly(picture as HTMLElement, place, direction).then(done) : done()
}

const transition: TransitionProps = {
  name: 'viewer',
  onEnter(_, done) {
    away.value = true
    stopSliding = onSlide(strip.value!, {
      index: () => index.value,
      count: () => images.length,
      end: show,
    })
    flyTo('in', done)
  },
  onLeave(_, done) {
    stopSliding()
    /** It can be out of sight again: turning a phone moves everything. */
    showPlace()
    flyTo('out', done)
  },
  onAfterLeave() {
    away.value = false
  },
}

function showOnceDecoded(event: Event) {
  const large = event.target as HTMLImageElement
  large.decode().then(() => large.style.opacity = '1', () => {})
}
</script>

<template>
  <VueFinalModal
    v-slot="{ close }"
    class="viewer"
    content-class="viewer__content"
    overlay-class="viewer__backdrop"
    overlay-transition="viewer-backdrop"
    :content-transition="transition"
    swipe-to-close="down"
    :focus-trap="{ preventScroll: true, setReturnFocus: previous => thumbnail(index) ?? previous }"
    :aria-label="image?.title"
    :style="{ '--color': image?.color }"
    @keydown="onKeydown"
    @dragstart.prevent
  >
    <div class="viewer__bar">
      <button type="button" class="icon-button" aria-label="Previous" :aria-disabled="index === 0" @click="show(index - 1)">
        <i class="icon icon--chevron-left" />
      </button>
      <p role="status">
        <span class="visually-hidden">{{ image?.title }}, </span>{{ index + 1 }} of {{ images.length }}
      </p>
      <button type="button" class="icon-button" aria-label="Next" :aria-disabled="index === images.length - 1" @click="show(index + 1)">
        <i class="icon icon--chevron-right" />
      </button>
      <button type="button" class="icon-button" aria-label="Close" @click="close">
        <i class="icon icon--x" />
      </button>
    </div>

    <div ref="strip" class="viewer__strip" :style="{ '--index': index, '--count': images.length }" @pointerdown="setGrip">
      <figure
        v-for="(slide, i) in images"
        :key="slide.large"
        class="viewer__slide"
        :style="{ '--width': slide.width, '--height': slide.height }"
        :inert="i !== index"
        @click.self="close"
      >
        <div class="viewer__picture" :style="{ background: slide.color }">
          <img :src="slide.small" :alt="slide.alt" decoding="sync">
          <img v-if="Math.abs(i - index) <= 1" :src="slide.large" alt="" @load="showOnceDecoded">
        </div>
        <figcaption class="viewer__caption" tabindex="0">
          <slot :image="slide" />
        </figcaption>
      </figure>
    </div>
  </VueFinalModal>
</template>
