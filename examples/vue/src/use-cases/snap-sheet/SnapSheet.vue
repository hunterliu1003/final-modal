<script setup lang="ts">
import type { SheetPosition, SheetStop } from './sheet'
import { VueFinalModal } from '@final-modal/vue'
import { onBeforeUnmount, onMounted, ref, useTemplateRef, watch } from 'vue'
import { createSheet } from './sheet'
import './snap-sheet.css'

const { stops } = defineProps<{
  /** From the lowest to the highest one. */
  stops: SheetStop[]
}>()

const emit = defineEmits<{
  /** In every frame in which it moves. */
  move: [position: SheetPosition]
}>()

const open = defineModel<boolean>({ required: true })
/** The place of the current stop in `stops`. */
const stop = defineModel<number>('stop', { required: true })

const header = useTemplateRef('header')
const list = useTemplateRef('list')
/** The sheet takes over from the page while it is all the way up, unless there is room beside it. */
const covers = ref(false)
/** Keeps the Tab key inside. A drag to the top moves no focus, and the page decides where it goes after closing. */
const trap = { initialFocus: false, returnFocusOnDeactivate: false } as const

let sheet: ReturnType<typeof createSheet> | undefined

function show(done = () => {}) {
  sheet ??= createSheet({
    panel: header.value!.parentElement!,
    header: header.value!,
    list: list.value!,
    stops,
    move(position) {
      covers.value = position.cover >= 1
      emit('move', position)
    },
    settle: next => stop.value = next,
    close: () => open.value = false,
  })
  sheet.open(stop.value, done)
}

const transition = {
  css: false,
  onEnter: (_: Element, done: () => void) => show(done),
  onLeave: (_: Element, done: () => void) => sheet!.close(done),
  onAfterLeave: destroy,
}

function destroy() {
  sheet?.destroy()
  sheet = undefined
}

watch(stop, next => sheet?.moveTo(next))
/** One that a server has rendered open does not enter. */
onMounted(() => header.value && !sheet && show())
onBeforeUnmount(destroy)

function go(next: number) {
  stop.value = Math.min(Math.max(next, 0), stops.length - 1)
}

const steps: Record<string, number> = { ArrowUp: 1, ArrowRight: 1, ArrowDown: -1, ArrowLeft: -1, Home: -Infinity, End: Infinity }

function onKeydown(event: KeyboardEvent) {
  const step = steps[event.key]
  if (!step || event.altKey || event.ctrlKey || event.metaKey)
    return
  event.preventDefault()
  go(stop.value + step)
}

/** What the keyboard has reached has to show. */
function onFocusin({ target }: FocusEvent) {
  if ((target as Element).matches(':focus-visible'))
    go(Math.max(stop.value, 1))
}
</script>

<template>
  <VueFinalModal
    v-model="open"
    content-class="sheet__panel"
    :content-transition="transition"
    :background="covers ? 'non-interactive' : 'interactive'"
    :click-to-close="false"
    :focus-trap="covers && trap"
    :lock-scroll="false"
    hide-overlay
    @click-outside="go(stop - 1)"
  >
    <div ref="header" class="sheet__header">
      <button
        type="button"
        class="sheet__handle"
        role="slider"
        aria-label="Height"
        aria-orientation="vertical"
        aria-valuemin="0"
        :aria-valuemax="stops.length - 1"
        :aria-valuenow="stop"
        :aria-valuetext="stops[stop]!.label"
        @click="stop = (stop + 1) % stops.length"
        @keydown="onKeydown"
      />
      <slot name="header" />
    </div>
    <div ref="list" class="sheet__list" tabindex="0" @focusin="onFocusin">
      <slot />
    </div>
  </VueFinalModal>
</template>
