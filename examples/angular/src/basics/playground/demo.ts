import { Component, signal, ViewEncapsulation } from '@angular/core'
import { FinalModal, FinalModalContent, FinalModalSwipeBanner } from '@final-modal/angular'
import { choices, initial, switches } from './options'

type Option = keyof typeof initial

@Component({
  selector: 'app-demo',
  imports: [FinalModal, FinalModalContent, FinalModalSwipeBanner],
  template: `
    <main class="stage playground">
      <div class="playground__text">
        <h1>Try the options</h1>
        <p>They are in the modal itself, so you see at once what each of them does.</p>
        <button type="button" class="button" (click)="open.set(!open())">{{ open() ? 'Close the modal' : 'Open the modal' }}</button>
      </div>
      @for (work of works; track work) {
        <img src="art/{{ work }}-1400.webp" alt="">
      }
    </main>

    <final-modal
      [(open)]="open"
      [clickToClose]="options().clickToClose"
      [escToClose]="options().escToClose"
      [lockScroll]="options().lockScroll"
      [focusTrap]="options().focusTrap && {}"
      [hideOverlay]="options().hideOverlay"
      [showSwipeBanner]="options().showSwipeBanner"
      [background]="options().background"
      [overlayBehavior]="options().overlayBehavior"
      [overlayTransition]="options().overlayTransition"
      [contentTransition]="options().contentTransition"
      [swipeToClose]="options().swipeToClose"
      [threshold]="options().threshold"
      class="options"
      overlayClass="options__overlay"
      contentClass="options__content"
      aria-labelledby="options-title"
    >
      <ng-container *finalModalContent>
        <h2 id="options-title">Options</h2>
        <div class="options__list">
          @for (name of switches; track name) {
            <label>
              {{ name }}
              <input type="checkbox" class="checkbox icon--check" [checked]="options()[name]" (change)="change(name, $event.target.checked)">
            </label>
          }
          @for (name of names; track name) {
            <label>
              {{ name }}
              <select #select (change)="change(name, choices[name][select.selectedIndex])">
                @for (value of choices[name]; track value) {
                  <option [selected]="value === options()[name]">{{ value }}</option>
                }
              </select>
            </label>
          }
        </div>
        <div class="options__buttons">
          <button type="button" class="button" (click)="options.set(initial)">Reset</button>
          <button type="button" class="button" (click)="anotherOpen.set(true)">Open another</button>
          <button type="button" class="button button--primary" (click)="open.set(false)">Close</button>
        </div>
      </ng-container>
      <div *finalModalSwipeBanner class="options__banner">Swipe from here</div>
    </final-modal>

    <final-modal
      [(open)]="anotherOpen"
      class="options"
      overlayClass="options__overlay"
      contentClass="options__content options__content--small"
      overlayTransition="vfm-fade"
      contentTransition="vfm-fade"
      aria-labelledby="another-title"
    >
      <ng-container *finalModalContent>
        <h2 id="another-title">Another modal</h2>
        <p>The one below keeps its overlay when overlayBehavior is persist.</p>
        <div class="options__buttons">
          <button type="button" class="button button--primary" (click)="anotherOpen.set(false)">Close</button>
        </div>
      </ng-container>
    </final-modal>
  `,
  styleUrl: './playground.css',
  encapsulation: ViewEncapsulation.None,
})
export class Demo {
  protected readonly works = ['wheat-field-with-cypresses', 'great-wave', 'harvesters']
  protected readonly switches = switches
  protected readonly choices = choices
  protected readonly names = Object.keys(choices) as (keyof typeof choices)[]
  protected readonly initial = initial
  protected readonly open = signal(false)
  protected readonly anotherOpen = signal(false)
  protected readonly options = signal(initial)

  protected change(name: Option, value: boolean | number | string) {
    this.options.update(options => ({ ...options, [name]: value }))
  }
}
