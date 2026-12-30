<script setup lang="ts">
import type { HungWork } from './demo'
import { computed, onMounted, ref, useTemplateRef } from 'vue'
import { artImage, artwork } from '../../art'
import { arrowStep } from '../../lib/arrow-step'
import { onDrag } from '../../lib/drag'
import { describePlace, gapsBeside, hanging, heightNear, kelvin, onWall, paints, scaleOf, showWork, tools, windows } from './demo'
import FloatingWindow from './FloatingWindow.vue'
import './demo.css'

const open = ref({ position: false, light: false, notes: false })

const works = ref(hanging)
const selected = ref('cypresses')
const work = computed(() => works.value.find(({ slug }) => slug === selected.value)!)
const gaps = computed(() => gapsBeside(work.value, works.value))

const paint = ref(paints[0]!)
const brightness = ref(150)
const warmth = ref(35)
const notes = ref('Prints first, so people meet Hokusai before Van Gogh.\nPaper fades: ask for 50 lux on the three prints.')

const wall = useTemplateRef('wall')
const moving = ref(false)
const dragging = ref(false)
const message = ref('')
let rest = 0

onMounted(() => showWork(wall.value!, work.value, 'instant'))

function move(x: number, y: number) {
  works.value = works.value.map(hung => hung.slug === selected.value ? onWall(hung, x, y) : hung)
  moving.value = true
  clearTimeout(rest)
  if (!dragging.value)
    rest = window.setTimeout(comeToRest, 1200)
}

function comeToRest() {
  moving.value = false
  message.value = describePlace(work.value, works.value)
}

const stops = new WeakMap<HTMLElement, () => void>()

const vDrag = {
  mounted(element: HTMLElement, { value: { slug } }: { value: HungWork }) {
    let from: HungWork
    stops.set(element, onDrag(element, {
      start({ event }) {
        /** A finger scrolls the wall, until it has selected a work. */
        if (event.pointerType === 'touch' && slug !== selected.value)
          return false
        selected.value = slug
        from = work.value
        dragging.value = true
      },
      move({ x, y }) {
        const scale = scaleOf(wall.value!)
        move(from.x + x / scale, heightNear(from.y, from.y - y / scale))
      },
      end() {
        dragging.value = false
        move(Math.round(work.value.x), Math.round(work.value.y))
      },
    }))
  },
  beforeUnmount: (element: HTMLElement) => stops.get(element)!(),
}

function onKeydown(event: KeyboardEvent, slug: string) {
  const step = arrowStep(event, 1)
  if (!step)
    return
  event.preventDefault()
  selected.value = slug
  move(work.value.x + step.x, work.value.y - step.y)
  showWork(wall.value!, work.value)
}

function onType(event: Event, side: 'x' | 'y') {
  const input = event.target as HTMLInputElement
  if (input.value) {
    const { x, y }: HungWork = { ...work.value, [side]: Math.round(input.valueAsNumber) }
    move(x, y)
    showWork(wall.value!, work.value)
  }
  /** What was typed may not be on the wall. */
  input.value = String(Math.round(work.value[side]))
}
</script>

<template>
  <main class="plan">
    <header class="plan__bar">
      <span class="plan__name">Atrium</span>
      <h1>Hanging plan</h1>
      <span class="muted">Van Gogh and Japan, north wall</span>
      <span id="hint" class="plan__hint muted">Drag a work, or use the arrow keys</span>
    </header>

    <div class="plan__stage">
      <div
        ref="wall"
        class="plan__wall"
        :class="{ 'plan__wall--dragging': dragging }"
        :style="{ '--paint': paint.color, '--paint-lit': paint.lit, '--lux': brightness, '--warmth': warmth }"
      >
        <div class="plan__bench" />
        <div class="plan__rail" />
        <div
          v-for="{ slug, x, y, width, height } in works"
          :key="slug"
          class="plan__lamp"
          :style="{ '--x': x, '--y': y, '--w': width, '--h': height }"
        />
        <div v-if="moving" class="plan__eye-level" />
        <ul>
          <li
            v-for="hung in works"
            :key="hung.slug"
            class="plan__work"
            :style="{ '--x': hung.x, '--y': hung.y, '--w': hung.width, '--h': hung.height, '--mat': hung.mat }"
          >
            <!-- Without a tabindex, Safari gives a button that is clicked no focus. The arrow keys need it. -->
            <button
              v-drag="hung"
              type="button"
              tabindex="0"
              :aria-pressed="hung.slug === selected"
              aria-describedby="hint"
              @click="selected = hung.slug"
              @keydown="onKeydown($event, hung.slug)"
            >
              <img :src="artImage(hung.slug)" :alt="artwork(hung.slug).title">
            </button>
          </li>
        </ul>
        <template v-if="moving">
          <div v-for="gap in gaps" :key="gap.side" class="plan__gap" :style="{ '--x': gap.x, '--y': work.y, '--w': gap.width }">
            <span>{{ Math.round(gap.width) }} cm</span>
          </div>
        </template>
      </div>
    </div>

    <div class="plan__tools" role="group" aria-label="Windows">
      <button v-for="{ id, title, icon } in tools" :key="id" type="button" tabindex="0" class="button" :aria-pressed="open[id]" @click="open[id] = !open[id]">
        <i class="icon" :class="`icon--${icon}`" />{{ title }}
      </button>
    </div>
    <p class="visually-hidden" role="status" v-text="message" />
  </main>

  <FloatingWindow v-model="open.position" title="Position" v-bind="windows.position">
    <div class="position">
      <div class="position__work">
        <img :src="artImage(selected)" alt="">
        <div>
          <div class="work-title">
            {{ artwork(selected).title }}
          </div>
          <div class="muted">
            {{ artwork(selected).size }}
          </div>
        </div>
      </div>
      <div class="position__fields">
        <label v-for="(label, side) in { x: 'From the left', y: 'Center height' }" :key="side" class="field">
          <span>{{ label }}</span>
          <input type="number" :value="Math.round(work[side])" @change="onType($event, side)">
          <span>cm</span>
        </label>
      </div>
    </div>
  </FloatingWindow>

  <FloatingWindow v-model="open.light" title="Light" v-bind="windows.light">
    <div class="light">
      <div class="light__sliders">
        <label>
          <span class="light__label">Brightness <span class="muted">{{ brightness }} lux</span></span>
          <input v-model.number="brightness" class="light__brightness" type="range" min="50" max="250" step="5" aria-label="Brightness" :aria-valuetext="`${brightness} lux`">
        </label>
        <label>
          <span class="light__label">Warmth <span class="muted">{{ kelvin(warmth) }} K</span></span>
          <input v-model.number="warmth" class="light__warmth" type="range" min="0" max="100" aria-label="Warmth" :aria-valuetext="`${kelvin(warmth)} K`">
        </label>
      </div>
      <div class="light__label">
        Wall color <span class="muted">{{ paint.name }}</span>
      </div>
      <div class="light__paints" role="radiogroup" aria-label="Wall color">
        <label v-for="option in paints" :key="option.name" :style="{ background: option.color }">
          <input v-model="paint" type="radio" name="paint" :value="option" :aria-label="option.name">
        </label>
      </div>
    </div>
  </FloatingWindow>

  <FloatingWindow v-model="open.notes" title="Notes" v-bind="windows.notes">
    <textarea v-model="notes" class="notes" aria-label="Notes" />
  </FloatingWindow>
</template>
