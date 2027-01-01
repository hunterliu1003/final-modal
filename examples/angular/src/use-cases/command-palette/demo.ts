import type { Command } from './commands'
import type { Sorting } from './data'
import { ApplicationRef, Component, computed, inject, signal, ViewEncapsulation } from '@angular/core'
import { injectModal } from '@final-modal/angular'
import { artImage, artworks } from '../../art'
import { CommandPalette } from './command-palette'
import { commandsFor, shortcut, sortings, sortWorks } from './data'

@Component({
  selector: 'app-demo',
  host: {
    '(window:keydown.meta.k)': '$event.preventDefault(); open()',
    '(window:keydown.control.k)': '$event.preventDefault(); open()',
  },
  template: `
    <div class="collection">
      <header class="collection__bar">
        <span class="collection__name">Atrium</span>
        <button type="button" class="collection__search" (click)="open()">
          <i class="icon icon--search"></i>
          <span>Search the collection</span>
          <kbd class="kbd">{{ shortcut }}</kbd>
        </button>
      </header>

      <main>
        <div class="collection__title">
          <h1>Collection</h1>
          <span class="muted">{{ works().length }} works, by {{ sortings[sorting()].toLowerCase() }}</span>
        </div>
        <ul class="collection__works">
          @for (work of sorted(); track work.slug) {
            <li>
              <button [id]="work.slug" type="button" class="collection__work" [aria-pressed]="work.slug === selected()" (click)="selected.set(work.slug)">
                <img [src]="artImage(work.slug)" alt="" [style.background]="work.color">
                <span class="work-title">{{ work.title }}</span>
                <span>{{ work.artist }}</span>
                <span class="muted">{{ work.room }}</span>
              </button>
            </li>
          }
        </ul>
      </main>

      <div class="collection__status" role="status">
        <!-- A new element for each: that is how the same text is said once more. -->
        @for (message of messages(); track message.id) {
          <p class="collection__message">{{ message.text }}</p>
        }
      </div>
    </div>
  `,
  styleUrl: './demo.css',
  encapsulation: ViewEncapsulation.None,
})
export class Demo {
  protected readonly artImage = artImage
  protected readonly shortcut = shortcut
  protected readonly sortings = sortings

  protected readonly works = signal(artworks)
  protected readonly sorting = signal<Sorting>('title')
  protected readonly sorted = computed(() => sortWorks(this.works(), this.sorting()))
  protected readonly selected = signal<string | undefined>(undefined)
  private readonly title = computed(() => this.works().find(({ slug }) => slug === this.selected())?.title)

  private readonly app = inject(ApplicationRef)
  private readonly palette = injectModal({
    component: CommandPalette,
    inputs: { placeholder: 'Search or run a command' },
    outputs: {
      run: command => this.run(command),
    },
  })

  /** It keeps the commands that it opens with: those for another work would show while it leaves. */
  protected open() {
    this.palette.open({ groups: commandsFor(this.selected()) })
    /** At once: the next letter is for the palette already, and a phone only shows its keyboard for a focus that comes with the press. */
    this.app.tick()
  }

  private run({ id, label }: Command) {
    const [action, value] = id.split(':')
    if (action === 'select') {
      this.selected.set(value)
      this.say(`Selected ${label}`)
    }
    else if (action === 'sort') {
      this.sorting.set(value as Sorting)
      this.say(`Sorted by ${label.toLowerCase()}`)
    }
    else if (action === 'theme') {
      document.documentElement.setAttribute('data-theme', value)
      this.say(`Theme: ${label.toLowerCase()}`)
    }
    else if (action === 'move') {
      this.works.update(works => works.map(work => work.slug === this.selected() ? { ...work, room: value } : work))
      this.say(`Moved ${this.title()} to ${label}`)
    }
    else if (action === 'favorite') {
      this.say(`Added ${this.title()} to favorites`)
    }
  }

  /** At most one. */
  protected readonly messages = signal<{ id: number, text: string }[]>([])
  private said = 0
  private timer?: number

  private say(text: string) {
    this.messages.set([{ id: this.said++, text }])
    clearTimeout(this.timer)
    this.timer = window.setTimeout(() => this.messages.set([]), 4000)
  }
}
