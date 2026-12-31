import type { Type, ViewRef } from '@angular/core'
import type { Name } from '../../../shared/fixture'
import { afterNextRender, ApplicationRef, Component, createComponent, DestroyRef, Directive, effect, EnvironmentInjector, inject, Injectable, Injector, input, signal, TemplateRef, untracked, ViewContainerRef } from '@angular/core'
import { FinalModals, injectModal } from '@final-modal/angular'
import { hookCalls } from '../../../shared/fixture'
import { NodeList } from './content'
import { FIXTURE, HOST, STATE } from './fixture'
import { BoundModal, NamedDialog, NamedModal } from './named'
import { OwnDialog } from './own'

@Injectable({ providedIn: 'root' })
export class Outside {
  readonly modal = injectModal({ component: NamedModal, inputs: { name: 'o' } })
}

@Component({
  selector: 'outer-modal',
  imports: [NamedModal],
  host: HOST,
  template: `<named-modal [name]="name()" />`,
})
class OuterModal {
  readonly name = input.required<Name>()

  constructor() {
    const page = inject(PageModals)
    page.handles.h = page.createHandle('h')
  }
}

@Component({ selector: 'overlay-panel', template: '' })
class OverlayPanel {
  constructor() {
    const page = inject(PageModals)
    page.handles.h = page.createHandle('h')
    if (page.config.open?.includes('h'))
      page.handles.h.open()
  }
}

/** Declares every modal, and creates the ones that are opened from code. */
@Component({
  selector: 'page-modals',
  imports: [NamedModal, NamedDialog, NodeList, OwnDialog],
  host: HOST,
  template: `
    @if (!config.place) {
      <named-modal name="a" />
      @if (config.inside !== 'b-in-a') {
        <named-modal name="b" />
      }
    }
    <named-modal name="c" />
    @if (!config.dialogInside) {
      <named-dialog name="d" />
    }
    @if (config.inside !== 'e-in-d') {
      <named-dialog name="e" />
    }
    <own-dialog
      #l
      [open]="state().shows.l"
      (openChange)="own.change($event)"
      (beforeOpen)="own.beforeOpen($event)"
      (opened)="own.opened()"
      (beforeClose)="own.beforeClose($event)"
      (closed)="own.closed()"
    >
      <node-list [nodes]="ownNodes" [close]="l.modal.close" />
    </own-dialog>
  `,
})
class PageModals {
  private readonly fixture = inject(FIXTURE)
  protected readonly state = inject(STATE)
  readonly config = this.fixture.config
  protected readonly own = this.fixture.events('l')
  protected readonly ownNodes = this.fixture.content('l')
  readonly handles = { h: this.createHandle('h'), k: this.createHandle('k') }

  constructor() {
    const { open, close, toggle, closeAll, opened } = inject(FinalModals)
    const app = inject(ApplicationRef)
    const injectors = { environmentInjector: inject(EnvironmentInjector), elementInjector: inject(Injector) }
    if (this.config.inside === 'h-in-overlay') {
      /** As a `ComponentPortal` does it. */
      afterNextRender(() => {
        const { hostView, location } = createComponent(OverlayPanel, injectors)
        document.body.append(location.nativeElement)
        app.attachView(hostView)
      })
    }
    afterNextRender(() => this.fixture.connect({ open, close, toggle, closeAll, opened, handles: this.handles, rendered: () => app.whenStable() }))
    inject(DestroyRef).onDestroy(() => hookCalls.push('page goes'))
  }

  createHandle(name: 'h' | 'k') {
    const { status: tell } = this.fixture.events(name)
    const outer = name === 'k' && this.config.inside === 'h-in-k'
    const component: Type<Pick<NamedModal, 'name'>> = outer ? OuterModal : this.config.bindsOpen ? BoundModal : NamedModal
    const { open, close, destroy, status } = injectModal({
      component,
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
    return { open: (as?: Name) => open(as && { name: as }), close, destroy, status }
  }
}

/** Like the page of a route: what opens modals from code is a part of it. */
@Component({ selector: 'whole-page', imports: [PageModals], template: `<page-modals />` })
class WholePage {}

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
  imports: [Keep, NamedModal, PageModals, WholePage],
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
        <whole-page />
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
