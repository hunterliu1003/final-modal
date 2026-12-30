import { Component, signal, ViewEncapsulation } from '@angular/core'
import { FinalModal, FinalModalContent } from '@final-modal/angular'
import { work } from './wall-text'

@Component({
  selector: 'app-demo',
  imports: [FinalModal, FinalModalContent],
  template: `
    <main class="stage">
      <h1 class="work-title">{{ work.title }}</h1>
      <p>{{ work.label }}</p>
      <button type="button" class="button" (click)="open.set(true)">Read the wall text</button>
    </main>

    <final-modal [(open)]="open" contentClass="wall-text" contentTransition="wall-text" hideOverlay aria-labelledby="wall-text-title">
      <ng-container *finalModalContent>
        <img [src]="work.image" [alt]="work.alt">
        <div class="wall-text__text">
          <h2 id="wall-text-title" class="work-title">{{ work.title }}</h2>
          <p class="muted">{{ work.label }}</p>
          @for (paragraph of work.text; track paragraph) {
            <p>{{ paragraph }}</p>
          }
        </div>
        <button type="button" class="icon-button" aria-label="Close" (click)="open.set(false)">
          <i class="icon icon--x"></i>
        </button>
      </ng-container>
    </final-modal>
  `,
  styleUrl: './wall-text.css',
  encapsulation: ViewEncapsulation.None,
})
export class Demo {
  protected readonly work = work
  protected readonly open = signal(false)
}
