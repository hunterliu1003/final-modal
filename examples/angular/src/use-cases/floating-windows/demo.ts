import type { ElementRef } from '@angular/core'
import type { HungWork } from './data'
import { afterNextRender, afterRenderEffect, Component, computed, signal, viewChild, viewChildren, ViewEncapsulation } from '@angular/core'
import { artImage, artwork } from '../../art'
import { arrowStep } from '../../lib/arrow-step'
import { onDrag } from '../../lib/drag'
import { describePlace, gapsBeside, hanging, heightNear, kelvin, onWall, paints, scaleOf, showWork, tools, windows } from './data'
import { ToolWindow } from './tool-window'

@Component({
  selector: 'app-demo',
  imports: [ToolWindow],
  template: `
    <main class="plan">
      <header class="plan__bar">
        <span class="plan__name">Atrium</span>
        <h1>Hanging plan</h1>
        <span class="muted">Van Gogh and Japan, north wall</span>
        <span id="hint" class="plan__hint muted">Drag a work, or use the arrow keys</span>
      </header>

      <div class="plan__stage">
        <div
          #wall
          class="plan__wall"
          [class.plan__wall--dragging]="dragging()"
          [style.--paint]="paint().color"
          [style.--paint-lit]="paint().lit"
          [style.--lux]="brightness()"
          [style.--warmth]="warmth()"
        >
          <div class="plan__bench"></div>
          <div class="plan__rail"></div>
          @for (hung of works(); track hung.slug) {
            <div class="plan__lamp" [style.--x]="hung.x" [style.--y]="hung.y" [style.--w]="hung.width" [style.--h]="hung.height"></div>
          }
          @if (moving()) {
            <div class="plan__eye-level"></div>
          }
          <ul>
            @for (hung of works(); track hung.slug) {
              <li
                class="plan__work"
                [style.--x]="hung.x"
                [style.--y]="hung.y"
                [style.--w]="hung.width"
                [style.--h]="hung.height"
                [style.--mat]="hung.mat"
              >
                <!-- Without a tabindex, Safari gives a button that is clicked no focus. The arrow keys need it. -->
                <button
                  #frame
                  type="button"
                  tabindex="0"
                  [aria-pressed]="hung.slug === selected()"
                  aria-describedby="hint"
                  (click)="selected.set(hung.slug)"
                  (keydown)="onKeydown($event, hung.slug)"
                >
                  <img [src]="artImage(hung.slug)" [alt]="artwork(hung.slug).title">
                </button>
              </li>
            }
          </ul>
          @if (moving()) {
            @for (gap of gaps(); track gap.side) {
              <div class="plan__gap" [style.--x]="gap.x" [style.--y]="work().y" [style.--w]="gap.width">
                <span>{{ round(gap.width) }} cm</span>
              </div>
            }
          }
        </div>
      </div>

      <div class="plan__tools" role="group" aria-label="Windows">
        @for (tool of tools; track tool.id) {
          <button type="button" tabindex="0" class="button" [aria-pressed]="open[tool.id]()" (click)="open[tool.id].set(!open[tool.id]())">
            <i class="icon icon--{{ tool.icon }}"></i>{{ tool.title }}
          </button>
        }
      </div>
      <p class="visually-hidden" role="status">{{ message() }}</p>
    </main>

    <app-tool-window [(open)]="open.position" title="Position" [start]="windows.position.start" [min]="windows.position.min">
      <div class="position">
        <div class="position__work">
          <img [src]="artImage(selected())" alt="">
          <div>
            <div class="work-title">{{ artwork(selected()).title }}</div>
            <div class="muted">{{ artwork(selected()).size }}</div>
          </div>
        </div>
        <div class="position__fields">
          @for (field of fields; track field.side) {
            <label class="field">
              <span>{{ field.label }}</span>
              <!-- Esc closes the window, and the browser would enter what is typed. -->
              <input
                #input
                type="number"
                [value]="round(work()[field.side])"
                (change)="onType(input, field.side)"
                (keydown.escape)="takeBack(input, field.side)"
              >
              <span>cm</span>
            </label>
          }
        </div>
      </div>
    </app-tool-window>

    <app-tool-window [(open)]="open.light" title="Light" [start]="windows.light.start" [min]="windows.light.min">
      <div class="light">
        <div class="light__sliders">
          <label>
            <span class="light__label">Brightness <span class="muted">{{ brightness() }} lux</span></span>
            <input
              class="light__brightness"
              type="range"
              min="50"
              max="250"
              step="5"
              aria-label="Brightness"
              aria-valuetext="{{ brightness() }} lux"
              [value]="brightness()"
              (input)="brightness.set($event.target.valueAsNumber)"
            >
          </label>
          <label>
            <span class="light__label">Warmth <span class="muted">{{ kelvin(warmth()) }} K</span></span>
            <input
              class="light__warmth"
              type="range"
              min="0"
              max="100"
              aria-label="Warmth"
              aria-valuetext="{{ kelvin(warmth()) }} K"
              [value]="warmth()"
              (input)="warmth.set($event.target.valueAsNumber)"
            >
          </label>
        </div>
        <div class="light__label">Wall color <span class="muted">{{ paint().name }}</span></div>
        <div class="light__paints" role="radiogroup" aria-label="Wall color">
          @for (option of paints; track option.name) {
            <label [style.background]="option.color">
              <input type="radio" name="paint" [aria-label]="option.name" [checked]="option === paint()" (change)="paint.set(option)">
            </label>
          }
        </div>
      </div>
    </app-tool-window>

    <app-tool-window [(open)]="open.notes" title="Notes" [start]="windows.notes.start" [min]="windows.notes.min">
      <textarea #field class="notes" aria-label="Notes" [value]="notes()" (input)="notes.set(field.value)"></textarea>
    </app-tool-window>
  `,
  styleUrl: './demo.css',
  encapsulation: ViewEncapsulation.None,
})
export class Demo {
  private readonly wall = viewChild.required<ElementRef<HTMLElement>>('wall')
  private readonly frames = viewChildren<ElementRef<HTMLElement>>('frame')

  protected readonly tools = tools
  protected readonly windows = windows
  protected readonly paints = paints
  protected readonly fields = [{ side: 'x', label: 'From the left' }, { side: 'y', label: 'Center height' }] as const
  protected readonly artImage = artImage
  protected readonly artwork = artwork
  protected readonly kelvin = kelvin
  protected readonly round = Math.round

  protected readonly open = { position: signal(false), light: signal(false), notes: signal(false) }

  protected readonly works = signal(hanging)
  protected readonly selected = signal('cypresses')
  protected readonly work = computed(() => this.works().find(({ slug }) => slug === this.selected())!)
  protected readonly gaps = computed(() => gapsBeside(this.work(), this.works()))

  protected readonly paint = signal(paints[0])
  protected readonly brightness = signal(150)
  protected readonly warmth = signal(35)
  protected readonly notes = signal('Prints first, so people meet Hokusai before Van Gogh.\nPaper fades: ask for 50 lux on the three prints.')

  protected readonly moving = signal(false)
  protected readonly dragging = signal(false)
  protected readonly message = signal('')
  private rest = 0

  constructor() {
    afterNextRender(() => showWork(this.wall().nativeElement, this.work(), 'instant'))

    afterRenderEffect((onCleanup) => {
      const stops = this.frames().map(({ nativeElement }, index) => this.makeDraggable(nativeElement, hanging[index].slug))
      onCleanup(() => stops.forEach(stop => stop()))
    })
  }

  private makeDraggable(frame: HTMLElement, slug: string) {
    let from: HungWork
    return onDrag(frame, {
      start: ({ event }): boolean | void => {
        /** A finger scrolls the wall, until it has selected a work. */
        if (event.pointerType === 'touch' && slug !== this.selected())
          return false
        this.selected.set(slug)
        from = this.work()
        this.dragging.set(true)
      },
      move: ({ x, y }) => {
        const scale = scaleOf(this.wall().nativeElement)
        this.move(from.x + x / scale, heightNear(from.y, from.y - y / scale))
      },
      end: () => {
        this.dragging.set(false)
        this.move(Math.round(this.work().x), Math.round(this.work().y))
      },
    })
  }

  private move(x: number, y: number) {
    this.works.update(works => works.map(hung => hung.slug === this.selected() ? onWall(hung, x, y) : hung))
    this.moving.set(true)
    clearTimeout(this.rest)
    if (!this.dragging())
      this.rest = window.setTimeout(() => this.comeToRest(), 1200)
  }

  private comeToRest() {
    this.moving.set(false)
    this.message.set(describePlace(this.work(), this.works()))
  }

  protected onKeydown(event: KeyboardEvent, slug: string) {
    const step = arrowStep(event, 1)
    if (!step)
      return
    event.preventDefault()
    this.selected.set(slug)
    this.move(this.work().x + step.x, this.work().y - step.y)
    showWork(this.wall().nativeElement, this.work())
  }

  protected onType(input: HTMLInputElement, side: 'x' | 'y') {
    if (input.value) {
      const { x, y }: HungWork = { ...this.work(), [side]: Math.round(input.valueAsNumber) }
      this.move(x, y)
      showWork(this.wall().nativeElement, this.work())
    }
    /** What was typed may not be on the wall. */
    this.takeBack(input, side)
  }

  protected takeBack(input: HTMLInputElement, side: 'x' | 'y') {
    input.value = String(Math.round(this.work()[side]))
  }
}
