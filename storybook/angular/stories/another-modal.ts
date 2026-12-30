import type { Args } from '@storybook/angular-vite'
import { Component, computed, inject, input } from '@angular/core'
import { FinalModal, FinalModalContent, FinalModals } from '@final-modal/angular'
import { overlays } from '../../shared/texts'

/** Each one opens the next, up to the `last`. A template cannot spread the options, so each one is written into it. */
@Component({
  selector: 'another-modal',
  imports: [FinalModal, FinalModalContent],
  template: `
    <button type="button" class="button button--primary" (click)="modal.open()">Open another</button>
    <final-modal
      #modal
      class="modal"
      [aria-labelledby]="'modal-title-' + level()"
      [overlayBehavior]="overlayBehavior()"
      [contentStyle]="{ '--level': level() }"
      [contentClass]="options()['contentClass']"
      [contentTransition]="options()['contentTransition']"
      [overlayTransition]="options()['overlayTransition']"
      [hideOverlay]="options()['hideOverlay']"
      [clickToClose]="options()['clickToClose']"
      [escToClose]="options()['escToClose']"
      [background]="options()['background']"
      [focusTrap]="options()['focusTrap']"
      [lockScroll]="options()['lockScroll']"
      [reserveScrollBarGap]="options()['reserveScrollBarGap']"
      [zIndexFn]="options()['zIndexFn']"
      [swipeToClose]="options()['swipeToClose']"
      [threshold]="options()['threshold']"
      [showSwipeBanner]="options()['showSwipeBanner']"
      [preventNavigationGestures]="options()['preventNavigationGestures']"
      [keepMounted]="options()['keepMounted']"
    >
      <ng-container *finalModalContent="let close">
        <h2 [id]="'modal-title-' + level()" class="modal__title">Modal {{ level() }}</h2>
        <p class="modal__text">{{ overlays[overlayBehavior()] }}</p>
        <div class="modal__buttons">
          @if (level() < last()) {
            <another-modal [options]="options()" [level]="level() + 1" [last]="last()" />
          }
          @if (level() > 2 && level() === last()) {
            <button type="button" class="button button--primary" (click)="closeAll()">Close all</button>
          }
          <button type="button" class="button" (click)="close()">Close</button>
        </div>
      </ng-container>
    </final-modal>
  `,
})
export class AnotherModal {
  readonly options = input.required<Args>()
  readonly level = input(2)
  readonly last = input(2)
  protected readonly overlayBehavior = computed(() => this.level() < this.last() ? 'persist' : 'auto')
  protected readonly closeAll = inject(FinalModals).closeAll
  protected readonly overlays = overlays
}
