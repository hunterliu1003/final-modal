import type { HungWork } from './demo'
import { createMemo, createSignal, createStore, flush, For, onSettled, Show, snapshot } from 'solid-js'
import { artImage, artwork } from '../../art'
import { arrowStep } from '../../lib/arrow-step'
import { onDrag } from '../../lib/drag'
import { describePlace, gapsBeside, hanging, heightNear, kelvin, onWall, paints, scaleOf, showWork, tools, windows } from './demo'
import { FloatingWindow } from './FloatingWindow'
import './demo.css'

const fields = [{ side: 'x', label: 'From the left' }, { side: 'y', label: 'Center height' }] as const

export default function Demo() {
  const [open, setOpen] = createStore({ position: false, light: false, notes: false })

  const [works, setWorks] = createStore(hanging)
  const [selected, setSelected] = createSignal('cypresses')
  const work = createMemo(() => works.find(({ slug }) => slug === selected())!)

  const [paint, setPaint] = createSignal(paints[0]!)
  const [brightness, setBrightness] = createSignal(150)
  const [warmth, setWarmth] = createSignal(35)
  const [notes, setNotes] = createSignal('Prints first, so people meet Hokusai before Van Gogh.\nPaper fades: ask for 50 lux on the three prints.')

  let wall!: HTMLDivElement
  const [moving, setMoving] = createSignal<'held' | 'released'>()
  const gaps = createMemo(() => moving() ? gapsBeside(work(), works) : [])
  const [message, setMessage] = createSignal('')
  let rest = 0

  onSettled(() => showWork(wall, work(), 'instant'))

  function toggle(id: keyof typeof open, next = !open[id]) {
    setOpen((draft) => {
      draft[id] = next
    })
  }

  function move(next: HungWork, held = false) {
    setWorks((draft) => {
      Object.assign(draft.find(({ slug }) => slug === next.slug)!, next)
    })
    setSelected(next.slug)
    setMoving(held ? 'held' : 'released')
    clearTimeout(rest)
    if (!held)
      rest = window.setTimeout(comeToRest, 1200)
  }

  function comeToRest() {
    setMoving(undefined)
    setMessage(describePlace(work(), works))
  }

  function moveTo(hung: HungWork, x: number, y: number) {
    const next = onWall(hung, x, y)
    move(next)
    showWork(wall, next)
  }

  function draggable(hung: HungWork) {
    let element!: HTMLElement
    onSettled(() => {
      let from: HungWork
      return onDrag(element, {
        start({ event }) {
          /** A finger scrolls the wall, until it has selected a work. */
          if (event.pointerType === 'touch' && hung.slug !== selected())
            return false
          from = snapshot(hung)
        },
        move({ x, y }) {
          const scale = scaleOf(wall)
          move(onWall(hung, from.x + x / scale, heightNear(from.y, from.y - y / scale)), true)
        },
        end: () => move(onWall(hung, Math.round(hung.x), Math.round(hung.y))),
      })
    })
    return (button: HTMLElement) => {
      element = button
    }
  }

  function onKeyDown(event: KeyboardEvent, hung: HungWork) {
    const step = arrowStep(event, 1)
    if (!step)
      return
    event.preventDefault()
    moveTo(hung, hung.x + step.x, hung.y - step.y)
  }

  function onType(input: HTMLInputElement, side: 'x' | 'y') {
    if (input.value) {
      const { x, y }: HungWork = { ...work(), [side]: Math.round(input.valueAsNumber) }
      moveTo(work(), x, y)
      flush()
    }
    /** What was typed may not be on the wall. */
    takeBack(input, side)
  }

  function takeBack(input: HTMLInputElement, side: 'x' | 'y') {
    input.value = String(Math.round(work()[side]))
  }

  return (
    <>
      <main class="plan">
        <header class="plan__bar">
          <span class="plan__name">Atrium</span>
          <h1>Hanging plan</h1>
          <span class="muted">Van Gogh and Japan, north wall</span>
          <span id="hint" class="plan__hint muted">Drag a work, or use the arrow keys</span>
        </header>

        <div class="plan__stage">
          <div
            ref={wall}
            class={['plan__wall', { 'plan__wall--dragging': moving() === 'held' }]}
            style={{ '--paint': paint().color, '--paint-lit': paint().lit, '--lux': brightness(), '--warmth': warmth() }}
          >
            <div class="plan__bench" />
            <div class="plan__rail" />
            <For each={works}>
              {hung => <div class="plan__lamp" style={{ '--x': hung.x, '--y': hung.y, '--w': hung.width, '--h': hung.height }} />}
            </For>
            <Show when={moving()}>
              <div class="plan__eye-level" />
            </Show>
            <ul>
              <For each={works}>
                {hung => (
                  <li class="plan__work" style={{ '--x': hung.x, '--y': hung.y, '--w': hung.width, '--h': hung.height, '--mat': hung.mat }}>
                    {/** Without a tabindex, Safari gives a button that is clicked no focus. The arrow keys need it. */}
                    <button
                      ref={draggable(hung)}
                      type="button"
                      tabindex="0"
                      aria-pressed={hung.slug === selected() ? 'true' : 'false'}
                      aria-describedby="hint"
                      onClick={() => setSelected(hung.slug)}
                      onKeyDown={event => onKeyDown(event, hung)}
                    >
                      <img src={artImage(hung.slug)} alt={artwork(hung.slug).title} />
                    </button>
                  </li>
                )}
              </For>
            </ul>
            <For each={gaps()} keyed={gap => gap.side}>
              {gap => (
                <div class="plan__gap" style={{ '--x': gap().x, '--y': work().y, '--w': gap().width }}>
                  <span>{`${Math.round(gap().width)} cm`}</span>
                </div>
              )}
            </For>
          </div>
        </div>

        <div class="plan__tools" role="group" aria-label="Windows">
          <For each={tools}>
            {tool => (
              <button type="button" tabindex="0" class="button" aria-pressed={open[tool.id] ? 'true' : 'false'} onClick={() => toggle(tool.id)}>
                <i class={['icon', `icon--${tool.icon}`]} />
                {tool.title}
              </button>
            )}
          </For>
        </div>
        <p class="visually-hidden" role="status">{message()}</p>
      </main>

      <FloatingWindow title="Position" open={open.position} onOpenChange={next => toggle('position', next)} {...windows.position}>
        <div class="position">
          <div class="position__work">
            <img src={artImage(selected())} alt="" />
            <div>
              <div class="work-title">{artwork(selected()).title}</div>
              <div class="muted">{artwork(selected()).size}</div>
            </div>
          </div>
          <div class="position__fields">
            <For each={fields}>
              {({ side, label }) => (
                <label class="field">
                  <span>{label}</span>
                  {/** Esc closes the window, and the browser would enter what is typed. */}
                  <input
                    type="number"
                    value={Math.round(work()[side])}
                    onChange={event => onType(event.currentTarget, side)}
                    onKeyDown={event => event.key === 'Escape' && takeBack(event.currentTarget, side)}
                  />
                  <span>cm</span>
                </label>
              )}
            </For>
          </div>
        </div>
      </FloatingWindow>

      <FloatingWindow title="Light" open={open.light} onOpenChange={next => toggle('light', next)} {...windows.light}>
        <div class="light">
          <div class="light__sliders">
            <label>
              <span class="light__label">
                {'Brightness '}
                <span class="muted">{`${brightness()} lux`}</span>
              </span>
              <input
                class="light__brightness"
                type="range"
                min="50"
                max="250"
                step="5"
                aria-label="Brightness"
                aria-valuetext={`${brightness()} lux`}
                value={brightness()}
                onInput={event => setBrightness(event.currentTarget.valueAsNumber)}
              />
            </label>
            <label>
              <span class="light__label">
                {'Warmth '}
                <span class="muted">{`${kelvin(warmth())} K`}</span>
              </span>
              <input
                class="light__warmth"
                type="range"
                min="0"
                max="100"
                aria-label="Warmth"
                aria-valuetext={`${kelvin(warmth())} K`}
                value={warmth()}
                onInput={event => setWarmth(event.currentTarget.valueAsNumber)}
              />
            </label>
          </div>
          <div class="light__label">
            {'Wall color '}
            <span class="muted">{paint().name}</span>
          </div>
          <div class="light__paints" role="radiogroup" aria-label="Wall color">
            <For each={paints}>
              {option => (
                <label style={{ background: option.color }}>
                  <input type="radio" name="paint" aria-label={option.name} checked={option === paint()} onChange={() => setPaint(option)} />
                </label>
              )}
            </For>
          </div>
        </div>
      </FloatingWindow>

      <FloatingWindow title="Notes" open={open.notes} onOpenChange={next => toggle('notes', next)} {...windows.notes}>
        <textarea class="notes" aria-label="Notes" value={notes()} onInput={event => setNotes(event.currentTarget.value)} />
      </FloatingWindow>
    </>
  )
}
