<script lang="ts">
  import type { HungWork } from './demo'
  import { onMount } from 'svelte'
  import { artImage, artwork } from '../../art'
  import { arrowStep } from '../../lib/arrow-step'
  import { onDrag } from '../../lib/drag'
  import { describePlace, gapsBeside, hanging, heightNear, kelvin, onWall, paints, scaleOf, showWork, tools, windows } from './demo'
  import FloatingWindow from './FloatingWindow.svelte'
  import './demo.css'

  const open = $state({ position: false, light: false, notes: false })

  const works = $state(hanging)
  let selected = $state('cypresses')
  const work = $derived(works.find(({ slug }) => slug === selected)!)
  const gaps = $derived(gapsBeside(work, works))

  let paint = $state.raw(paints[0]!)
  let brightness = $state(150)
  let warmth = $state(35)
  let notes = $state('Prints first, so people meet Hokusai before Van Gogh.\nPaper fades: ask for 50 lux on the three prints.')
  const fields = [{ side: 'x', label: 'From the left' }, { side: 'y', label: 'Center height' }] as const

  let wall: HTMLElement
  let moving = $state(false)
  let dragging = $state(false)
  let message = $state('')
  let rest = 0

  onMount(() => showWork(wall, work, 'instant'))

  function move(x: number, y: number) {
    Object.assign(work, onWall(work, x, y))
    moving = true
    clearTimeout(rest)
    if (!dragging)
      rest = window.setTimeout(comeToRest, 1200)
  }

  function comeToRest() {
    moving = false
    message = describePlace(work, works)
  }

  function draggable(slug: string) {
    return (element: HTMLElement) => {
      let from: HungWork
      return onDrag(element, {
        start({ event }) {
          /** A finger scrolls the wall, until it has selected a work. */
          if (event.pointerType === 'touch' && slug !== selected)
            return false
          selected = slug
          from = { ...work }
          dragging = true
        },
        move({ x, y }) {
          const scale = scaleOf(wall)
          move(from.x + x / scale, heightNear(from.y, from.y - y / scale))
        },
        end() {
          dragging = false
          move(Math.round(work.x), Math.round(work.y))
        },
      })
    }
  }

  function onkeydown(event: KeyboardEvent, slug: string) {
    const step = arrowStep(event, 1)
    if (!step)
      return
    event.preventDefault()
    selected = slug
    move(work.x + step.x, work.y - step.y)
    showWork(wall, work)
  }

  function onType(input: HTMLInputElement, side: 'x' | 'y') {
    if (input.value) {
      const { x, y }: HungWork = { ...work, [side]: Math.round(input.valueAsNumber) }
      move(x, y)
      showWork(wall, work)
    }
    /** What was typed may not be on the wall. */
    takeBack(input, side)
  }

  function takeBack(input: HTMLInputElement, side: 'x' | 'y') {
    input.value = String(Math.round(work[side]))
  }
</script>

<main class="plan">
  <header class="plan__bar">
    <span class="plan__name">Atrium</span>
    <h1>Hanging plan</h1>
    <span class="muted">Van Gogh and Japan, north wall</span>
    <span id="hint" class="plan__hint muted">Drag a work, or use the arrow keys</span>
  </header>

  <div class="plan__stage">
    <div
      bind:this={wall}
      class={['plan__wall', dragging && 'plan__wall--dragging']}
      style:--paint={paint.color}
      style:--paint-lit={paint.lit}
      style:--lux={brightness}
      style:--warmth={warmth}
    >
      <div class="plan__bench"></div>
      <div class="plan__rail"></div>
      {#each works as { slug, x, y, width, height } (slug)}
        <div class="plan__lamp" style:--x={x} style:--y={y} style:--w={width} style:--h={height}></div>
      {/each}
      {#if moving}
        <div class="plan__eye-level"></div>
      {/if}
      <ul>
        {#each works as { slug, x, y, width, height, mat } (slug)}
          <li class="plan__work" style:--x={x} style:--y={y} style:--w={width} style:--h={height} style:--mat={mat}>
            <!-- Without a tabindex, Safari gives a button that is clicked no focus. The arrow keys need it. -->
            <button
              type="button"
              tabindex="0"
              aria-pressed={slug === selected}
              aria-describedby="hint"
              onclick={() => selected = slug}
              onkeydown={event => onkeydown(event, slug)}
              {@attach draggable(slug)}
            >
              <img src={artImage(slug)} alt={artwork(slug).title}>
            </button>
          </li>
        {/each}
      </ul>
      {#if moving}
        {#each gaps as gap (gap.side)}
          <div class="plan__gap" style:--x={gap.x} style:--y={work.y} style:--w={gap.width}>
            <span>{Math.round(gap.width)} cm</span>
          </div>
        {/each}
      {/if}
    </div>
  </div>

  <div class="plan__tools" role="group" aria-label="Windows">
    {#each tools as { id, title, icon } (id)}
      <button type="button" tabindex="0" class="button" aria-pressed={open[id]} onclick={() => open[id] = !open[id]}>
        <i class="icon icon--{icon}"></i>{title}
      </button>
    {/each}
  </div>
  <p class="visually-hidden" role="status">{message}</p>
</main>

<FloatingWindow bind:open={open.position} title="Position" {...windows.position}>
  <div class="position">
    <div class="position__work">
      <img src={artImage(selected)} alt="">
      <div>
        <div class="work-title">{artwork(selected).title}</div>
        <div class="muted">{artwork(selected).size}</div>
      </div>
    </div>
    <div class="position__fields">
      {#each fields as { side, label } (side)}
        <label class="field">
          <span>{label}</span>
          <!-- Esc closes the window, and the browser would enter what is typed. -->
          <input
            type="number"
            value={Math.round(work[side])}
            onchange={event => onType(event.currentTarget, side)}
            onkeydown={event => event.key === 'Escape' && takeBack(event.currentTarget, side)}
          >
          <span>cm</span>
        </label>
      {/each}
    </div>
  </div>
</FloatingWindow>

<FloatingWindow bind:open={open.light} title="Light" {...windows.light}>
  <div class="light">
    <div class="light__sliders">
      <label>
        <span class="light__label">Brightness <span class="muted">{brightness} lux</span></span>
        <input bind:value={brightness} class="light__brightness" type="range" min="50" max="250" step="5" aria-label="Brightness" aria-valuetext="{brightness} lux">
      </label>
      <label>
        <span class="light__label">Warmth <span class="muted">{kelvin(warmth)} K</span></span>
        <input bind:value={warmth} class="light__warmth" type="range" min="0" max="100" aria-label="Warmth" aria-valuetext="{kelvin(warmth)} K">
      </label>
    </div>
    <div class="light__label">Wall color <span class="muted">{paint.name}</span></div>
    <div class="light__paints" role="radiogroup" aria-label="Wall color">
      {#each paints as option (option.name)}
        <label style:background={option.color}>
          <input bind:group={paint} type="radio" name="paint" value={option} aria-label={option.name}>
        </label>
      {/each}
    </div>
  </div>
</FloatingWindow>

<FloatingWindow bind:open={open.notes} title="Notes" {...windows.notes}>
  <textarea bind:value={notes} class="notes" aria-label="Notes"></textarea>
</FloatingWindow>
