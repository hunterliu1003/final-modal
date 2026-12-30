import { Component, signal, ViewEncapsulation } from '@angular/core'
import { FinalModal, FinalModalContent } from '@final-modal/angular'
import { rules } from './rules'

@Component({
  selector: 'app-demo',
  imports: [FinalModal, FinalModalContent],
  template: `
    <main class="stage">
      <h1>Before you come</h1>
      <p>Ten short rules keep the art safe, and the rooms pleasant.</p>
      <button type="button" class="button" (click)="open.set(true)">Visitor rules</button>
      <img class="rules__picture" src="art/harvesters-1400.webp" alt="">
    </main>

    <final-modal
      [(open)]="open"
      class="rules"
      overlayClass="rules__overlay"
      contentClass="rules__content"
      overlayTransition="rules"
      contentTransition="rules"
      [focusTrap]="{ initialFocus: '.rules__text' }"
      aria-labelledby="rules-title"
    >
      <ng-container *finalModalContent>
        <div class="rules__header">
          <h2 id="rules-title">Visitor rules</h2>
          <button type="button" class="icon-button" aria-label="Close" (click)="open.set(false)">
            <i class="icon icon--x"></i>
          </button>
        </div>
        <!-- It has the focus, so the arrow keys scroll it. -->
        <div class="rules__text" tabindex="0" role="region" aria-labelledby="rules-title">
          <ol>
            @for (rule of rules; track rule.title) {
              <li>
                <h3>{{ rule.title }}</h3>
                <p>{{ rule.text }}</p>
              </li>
            }
          </ol>
        </div>
        <div class="rules__footer">
          <button type="button" class="button button--primary" (click)="open.set(false)">Got it</button>
        </div>
      </ng-container>
    </final-modal>
  `,
  styleUrl: './visitor-rules.css',
  encapsulation: ViewEncapsulation.None,
})
export class Demo {
  protected readonly rules = rules
  protected readonly open = signal(false)
}
