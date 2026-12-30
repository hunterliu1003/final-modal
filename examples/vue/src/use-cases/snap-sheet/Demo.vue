<script setup lang="ts">
import type { Artwork } from '../../art'
import type { SheetPosition } from './sheet'
import { computed, nextTick, onMounted, ref, useTemplateRef, watch } from 'vue'
import { collection, describe, focusOn, stops } from './demo'
import FloorPlan from './FloorPlan.vue'
import SnapSheet from './SnapSheet.vue'
import WorkDetails from './WorkDetails.vue'
import WorkList from './WorkList.vue'
import './demo.css'

const page = useTemplateRef('page')
const opener = useTemplateRef('opener')
const heading = useTemplateRef('heading')

const open = ref(true)
const stop = ref(0)
/** A server does not know how wide the screen is. */
onMounted(() => stop.value = matchMedia('(min-width: 48rem)').matches ? 1 : 0)
/** On a phone the highest stop leaves nothing of the plan to use. */
const covered = ref(false)

const room = ref<string>()
const work = ref<Artwork>()
const header = computed(() => describe(room.value, work.value))
const groups = computed(() => collection.filter(group => !room.value || group.room === room.value))

function onMove({ height, cover }: SheetPosition) {
  page.value!.style.setProperty('--sheet', `${height}px`)
  page.value!.style.setProperty('--cover', `${cover}`)
  covered.value = cover >= 1
}

/** Next to as much of the plan as it needs. */
function showSheet() {
  open.value = true
  stop.value = 1
}

function showRoom(name: string) {
  room.value = name === room.value && !work.value ? undefined : name
  work.value = undefined
  showSheet()
}

function showWork(next: Artwork) {
  work.value = next
  /** The list to go back to has it, too. */
  if (room.value)
    room.value = next.room
  if (!open.value || covered.value || stop.value === 0)
    showSheet()
}

function back() {
  if (work.value)
    work.value = undefined
  else if (room.value)
    room.value = undefined
  else
    open.value = false
}

/** The focus goes along with what the sheet shows, unless it is on the plan. */
watch([open, room, work], async (_, [, , left]) => {
  await nextTick()
  if (page.value!.contains(document.activeElement))
    return
  const row = left && !work.value && document.getElementById(`work-${left.slug}`)
  if (!open.value)
    focusOn(opener.value!)
  else if (row)
    focusOn(row)
  else if (document.activeElement === document.body)
    focusOn(heading.value!)
})
</script>

<template>
  <div class="museum">
    <main ref="page" class="museum__page" :inert="open && covered" @keydown.esc="open && back()">
      <header class="museum__bar">
        <span class="museum__name">Atrium</span>
        <h1>Ground floor</h1>
      </header>
      <FloorPlan :room="work?.room ?? room" :work @room="showRoom" @work="showWork" />
      <button v-if="!open" ref="opener" type="button" class="button button--primary museum__open" @click="showSheet">
        <i class="icon icon--list" /> Show the works
      </button>
    </main>

    <SnapSheet v-model="open" v-model:stop="stop" :stops aria-label="Works" :esc-to-close="false" @keydown.esc="back" @move="onMove">
      <template #header>
        <div class="works__header">
          <div aria-live="polite">
            <h2 ref="heading" tabindex="-1" :class="{ 'work-title': work }">
              {{ header.title }}
            </h2>
            <p class="muted">
              {{ header.line }}
            </p>
          </div>
          <button type="button" class="icon-button" :aria-label="header.back" @click="back">
            <i class="icon icon--x" />
          </button>
        </div>
      </template>
      <WorkDetails v-if="work" :key="work.slug" :work />
      <WorkList v-else :groups @choose="showWork" />
    </SnapSheet>
  </div>
</template>
