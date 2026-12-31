import type { ElementRef } from '@angular/core'
import type { Command, CommandGroup } from './commands'
import { afterNextRender, afterRenderEffect, ApplicationRef, Component, computed, inject, input, linkedSignal, output, signal, viewChild } from '@angular/core'
import { autoHeight } from '../../lib/auto-height'
import { search } from './commands'

let count = 0

@Component({
  selector: 'app-command-list',
  host: { style: 'display: contents' },
  template: `
    <div class="palette__search">
      @if (parent(); as parent) {
        <button type="button" class="palette__path" aria-label="Back from {{ parent.label }}" (click)="back()">
          <i class="icon icon--chevron-left"></i>{{ parent.label }}
        </button>
      }
      @else {
        <i class="icon icon--search"></i>
      }
      <input
        #field
        type="text"
        role="combobox"
        aria-expanded="true"
        aria-autocomplete="list"
        [aria-controls]="id"
        [aria-activedescendant]="active() && idOf(active()!)"
        [aria-label]="placeholder()"
        [placeholder]="parent() ? 'Search' : placeholder()"
        autocomplete="off"
        spellcheck="false"
        enterkeyhint="go"
        [value]="query()"
        (input)="find($event.target.value)"
        (keydown)="onKeydown($event)"
      >
    </div>

    <!-- The mouse does not take the focus from the search field. -->
    <div #results class="palette__results" (mousedown)="$event.preventDefault()">
      <div #content>
        <!-- Always one: a new path makes a new list, which slides in. -->
        @for (shown of [path()]; track shown) {
          <div #list [id]="id" class="palette__list" role="listbox" aria-label="Commands" [attr.data-direction]="direction()">
            @for (group of found(); track $index) {
              <div role="group" [aria-label]="group.label">
                <div class="palette__label" aria-hidden="true">{{ group.label }}</div>
                @for (command of group.commands; track command.id) {
                  <div
                    [id]="idOf(command)"
                    class="palette__command"
                    role="option"
                    [aria-selected]="command === active()"
                    (mousemove)="point($event, command)"
                    (click)="choose(command)"
                  >
                    @if (command.image) {
                      <img [src]="command.image" alt="">
                    }
                    @else {
                      <i class="icon icon--{{ command.icon }}"></i>
                    }
                    <span class="palette__name">{{ command.label }}</span>
                    @if (command.hint) {
                      <span class="palette__hint">{{ command.hint }}</span>
                    }
                    @if (command.children) {
                      <i class="icon icon--chevron-right"></i>
                    }
                  </div>
                }
              </div>
            }
          </div>
        }
        @if (!commands().length) {
          <div class="palette__empty">Nothing matches “{{ query() }}”</div>
        }
      </div>
    </div>

    <div class="palette__keys" aria-hidden="true">
      <span><kbd class="kbd">↑</kbd><kbd class="kbd">↓</kbd> to move</span>
      <span><kbd class="kbd">↵</kbd> to run</span>
      <span><kbd class="kbd">esc</kbd> {{ parent() ? 'to go back' : 'to close' }}</span>
    </div>
    <span class="visually-hidden" role="status">{{ commands().length === 1 ? '1 result' : commands().length + ' results' }}</span>
  `,
})
export class CommandList {
  readonly groups = input.required<CommandGroup[]>()
  readonly placeholder = input.required<string>()
  readonly run = output<Command>()

  private readonly app = inject(ApplicationRef)
  private readonly field = viewChild.required<ElementRef<HTMLInputElement>>('field')
  private readonly results = viewChild.required<ElementRef<HTMLElement>>('results')
  private readonly content = viewChild.required<ElementRef<HTMLElement>>('content')
  private readonly list = viewChild.required<ElementRef<HTMLElement>>('list')
  protected readonly id = `commands-${++count}`

  /** The commands whose children are shown, from the outermost to the innermost. */
  protected readonly path = signal<Command[]>([])
  protected readonly parent = computed(() => this.path().at(-1))
  protected readonly direction = signal<'forward' | 'back'>('forward')
  protected readonly query = signal('')
  protected readonly found = computed(() => search(this.parent()?.children ?? this.groups(), this.query()))
  protected readonly commands = computed(() => this.found().flatMap(group => group.commands))
  /** The first one again, as soon as others are found. */
  protected readonly active = linkedSignal(() => this.commands().at(0))

  constructor() {
    afterNextRender(() => this.field().nativeElement.focus())
    afterRenderEffect(onCleanup => onCleanup(autoHeight(this.results().nativeElement, this.content().nativeElement)))
  }

  protected idOf(command: Command) {
    return `${this.id}-${this.commands().indexOf(command)}`
  }

  protected find(query: string) {
    this.query.set(query)
    this.list().nativeElement.scrollTop = 0
  }

  protected point({ movementX, movementY }: MouseEvent, command: Command) {
    /** In WebKit it also comes, without any movement, for what the list scrolls under the mouse. */
    if (movementX || movementY)
      this.active.set(command)
  }

  protected choose(command: Command) {
    if (command.children)
      this.go([...this.path(), command], 'forward')
    else
      this.run.emit(command)
  }

  protected back() {
    this.go(this.path().slice(0, -1), 'back')
    this.field().nativeElement.focus()
  }

  protected onKeydown(event: KeyboardEvent) {
    /** The keys of an input method: in Safari, the one that ends the word comes after the composition, and only its code tells. */
    if (event.isComposing || event.keyCode === 229)
      return
    const active = this.active()
    if (event.key === 'ArrowDown' && active)
      this.move(1)
    else if (event.key === 'ArrowUp' && active)
      this.move(-1)
    /** A key held down for a little too long is not for what it has just opened. */
    else if (event.repeat)
      return
    else if (event.key === 'Enter' && active)
      this.choose(active)
    else if (this.parent() && (event.key === 'Escape' || (event.key === 'Backspace' && !this.query())))
      this.back()
    else
      return
    event.preventDefault()
    /** Esc leaves a submenu before it closes the modal. */
    event.stopPropagation()
  }

  private move(step: number) {
    const commands = this.commands()
    const next = commands.at((commands.indexOf(this.active()!) + step) % commands.length)!
    this.active.set(next)
    document.getElementById(this.idOf(next))?.scrollIntoView({ block: 'nearest' })
  }

  private go(path: Command[], direction: 'forward' | 'back') {
    this.path.set(path)
    this.direction.set(direction)
    this.query.set('')
    /** At once: the next letter must not come after those of the last search. */
    this.app.tick()
  }
}
