import type { ViewRef } from '@angular/core'
import { afterNextRender, Component, DestroyRef, Directive, effect, inject, Injectable, input, signal, TemplateRef, untracked, ViewContainerRef } from '@angular/core'
import { FinalModals, injectModal } from '@final-modal/angular'
import { FIXTURE, HOST, STATE } from './fixture'
import { NamedDialog, NamedModal } from './named'

@Injectable({ providedIn: 'root' })
export class Outside {
  readonly modal = injectModal({ component: NamedModal, inputs: { name: 'o' } })
}

/** Declares every modal, and creates the ones that are opened from code. */
@Component({
  selector: 'page-modals',
  imports: [NamedModal, NamedDialog],
  host: HOST,
  template: `
    @if (!config.place) {
      <named-modal name="a" />
      @if (!config.inside) {
        <named-modal name="b" />
      }
    }
    <named-modal name="c" />
    @if (!config.dialogInside) {
      <named-dialog name="d" />
    }
    <named-dialog name="e" />
  `,
})
class PageModals {
  private readonly fixture = inject(FIXTURE)
  protected readonly config = this.fixture.config

  constructor() {
    const handles = { h: this.createHandle('h'), k: this.createHandle('k') }
    const { open, close, toggle, closeAll, opened } = inject(FinalModals)
    afterNextRender(() => this.fixture.connect({ open, close, toggle, closeAll, opened: () => [...opened()] as any, handles }))
  }

  private createHandle(name: 'h' | 'k') {
    const { status: tell } = this.fixture.events(name)
    const { open, close, destroy, status } = injectModal({
      component: NamedModal,
      inputs: { name },
      keepMounted: name === 'k',
      defaultOpen: this.fixture.get().props[name].defaultOpen,
    })
    let last = status()
    effect(() => {
      if (status() !== last)
        tell(status())
      last = status()
    })
    return { open: () => open(), close, destroy, status }
  }
}

/** Takes a part of the page out and puts it back with its state, as a `RouteReuseStrategy` does. */
@Directive({ selector: '[keep]' })
class Keep {
  readonly keep = input.required<boolean>()

  constructor() {
    const template = inject(TemplateRef)
    const container = inject(ViewContainerRef)
    let view: ViewRef | undefined
    effect(() => {
      const shown = this.keep()
      untracked(() => {
        if (!shown)
          container.detach()
        else if (view)
          container.insert(view)
        else
          view = container.createEmbeddedView(template)
      })
    })
    inject(DestroyRef).onDestroy(() => view?.destroy())
  }
}

@Component({
  selector: '#app',
  imports: [Keep, NamedModal, PageModals],
  template: `
    <main>
      <button id="page-button" [attr.data-clicks]="clicks()" (click)="clicks.set(clicks() + 1)">Page</button>
      <input id="page-input">
      <button id="open-a" (click)="fixture.setShow('a', true)">Open a</button>
      <button id="open-d" (click)="fixture.setShow('d', true)">Open d</button>
      <button id="open-h" (click)="fixture.openHandle('h')">Open h</button>
      @for (name of ['scroller', 'relative']; track name) {
        <div [id]="name">
          @if (config.place === name) {
            <named-modal name="a" />
            @if (!config.inside) {
              <named-modal name="b" />
            }
          }
          <div class="filler"></div>
        </div>
      }
      @if (config.hideable) {
        <page-modals *keep="!state().hidden" />
      }
      @else if (state().mounted.page) {
        <page-modals />
      }
      <div class="tall"></div>
    </main>
  `,
})
export class App {
  protected readonly fixture = inject(FIXTURE)
  protected readonly state = inject(STATE)
  protected readonly config = this.fixture.config
  protected readonly clicks = signal(0)
}
