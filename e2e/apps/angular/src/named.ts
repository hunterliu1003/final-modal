import type { Name } from '../../../shared/fixture'
import { Component, computed, forwardRef, inject, input, model } from '@angular/core'
import { FinalDialog, FinalModal, FinalModalContent, FinalModalSwipeBanner } from '@final-modal/angular'
import { ModalContent } from './content'
import { FIXTURE, HOST, STATE } from './fixture'

/** Declared, or opened from code: whoever does that holds the open state then. */
@Component({
  selector: 'named-modal',
  imports: [FinalModal, FinalModalContent, FinalModalSwipeBanner, forwardRef(() => ModalContent)],
  host: HOST,
  template: `
    @if (state().mounted[name()]) {
      <final-modal
        [open]="open()"
        [modalId]="props().modalId"
        [id]="name()"
        [attributes]="props().attributes"
        [class]="'center ' + (props().class ?? '')"
        [style]="props().style"
        [contentClass]="'box ' + (props().contentClass ?? '')"
        [contentStyle]="props().contentStyle"
        [overlayClass]="props().overlayClass"
        [overlayStyle]="props().overlayStyle"
        [appendTo]="props().appendTo"
        [keepMounted]="props().keepMounted"
        [hideOverlay]="props().hideOverlay"
        [overlayBehavior]="props().overlayBehavior"
        [overlayTransition]="props().overlayTransition"
        [contentTransition]="props().contentTransition"
        [clickToClose]="props().clickToClose"
        [escToClose]="props().escToClose"
        [background]="props().background"
        [focusTrap]="props().focusTrap"
        [lockScroll]="props().lockScroll"
        [reserveScrollBarGap]="props().reserveScrollBarGap"
        [zIndexFn]="props().zIndexFn"
        [swipeToClose]="props().swipeToClose"
        [threshold]="props().threshold"
        [showSwipeBanner]="props().showSwipeBanner"
        [preventNavigationGestures]="props().preventNavigationGestures"
        (openChange)="fromCode() ? events().changeOnly($event) : events().change($event)"
        (beforeOpen)="events().beforeOpen($event)"
        (opened)="events().opened()"
        (beforeClose)="events().beforeClose($event)"
        (closed)="events().closed()"
        (clickOutside)="events().clickOutside()"
      >
        <modal-content *finalModalContent="let close" [name]="name()" [close]="close" [text]="props().text" />
        @if (props().swipeBanner) {
          <div *finalModalSwipeBanner id="banner"></div>
        }
      </final-modal>
    }
  `,
})
export class NamedModal {
  readonly name = input.required<Name>()
  protected readonly state = inject(STATE)
  private readonly fixture = inject(FIXTURE)
  protected readonly fromCode = computed(() => ['h', 'k', 'o'].includes(this.name()))
  protected readonly open = computed(() => this.fromCode() ? undefined : this.state().shows[this.name()])
  protected readonly props = computed(() => this.state().props[this.name()])
  protected readonly events = computed(() => this.fixture.events(this.name()))
}

@Component({
  selector: 'bound-modal',
  imports: [FinalModal, FinalModalContent, forwardRef(() => ModalContent)],
  host: HOST,
  template: `
    <final-modal
      [(open)]="open"
      [id]="name()"
      (opened)="events().opened()"
      (closed)="events().closed()"
    >
      <modal-content *finalModalContent [name]="name()" [close]="close" />
    </final-modal>
  `,
})
export class BoundModal {
  readonly name = input.required<Name>()
  readonly open = model<boolean>()
  private readonly fixture = inject(FIXTURE)
  protected readonly events = computed(() => this.fixture.events(this.name()))
  protected readonly close = () => this.open.set(false)
}

@Component({
  selector: 'named-dialog',
  imports: [FinalDialog, FinalModalContent, forwardRef(() => ModalContent)],
  host: HOST,
  template: `
    @if (state().mounted[name()]) {
      <final-dialog
        [open]="state().shows[name()]"
        [modalId]="props().modalId"
        [id]="name()"
        [attributes]="props().attributes"
        [modal]="props().modal"
        [lockScroll]="props().lockScroll"
        [closedby]="props().closedby"
        (openChange)="events().change($event)"
        (beforeOpen)="events().beforeOpen($event)"
        (opened)="events().opened()"
        (beforeClose)="events().beforeClose($event)"
        (closed)="events().closed()"
        (dialogCancel)="events().cancel($event)"
        (dialogClose)="events().close($any($event.currentTarget))"
      >
        <modal-content *finalModalContent="let close" [name]="name()" [close]="close" />
      </final-dialog>
    }
  `,
})
export class NamedDialog {
  readonly name = input.required<'d' | 'e'>()
  protected readonly state = inject(STATE)
  private readonly fixture = inject(FIXTURE)
  protected readonly props = computed(() => this.state().props[this.name()])
  protected readonly events = computed(() => this.fixture.events(this.name()))
}
