import type { ElementRef } from '@angular/core'
import { Component, signal, viewChild, ViewEncapsulation } from '@angular/core'
import { injectConfirm } from './inject-confirm'

const works = [
  { title: 'Irises', artist: 'Vincent van Gogh', image: 'art/irises-640.webp' },
  { title: 'The Dance Class', artist: 'Edgar Degas', image: 'art/dance-class-640.webp' },
  { title: 'The Harvesters', artist: 'Pieter Bruegel the Elder', image: 'art/harvesters-640.webp' },
]

@Component({
  selector: 'app-demo',
  template: `
    <main class="stage">
      <h1 #heading tabindex="-1">Your list</h1>
      <p role="status">{{ status() }}</p>
      <ul class="your-list">
        @for (work of list(); track work.title) {
          <li>
            <img [src]="work.image" alt="">
            <div>
              <div class="work-title">{{ work.title }}</div>
              <div class="muted">{{ work.artist }}</div>
            </div>
            <button type="button" class="icon-button" aria-label="Remove {{ work.title }}" (click)="remove(work.title)">
              <i class="icon icon--trash-2"></i>
            </button>
          </li>
        }
      </ul>
      @if (list().length < works.length) {
        <button type="button" class="button" (click)="change(works, 'Everything is back on your list.')">Put everything back</button>
      }
    </main>
  `,
  styleUrl: './your-list.css',
  encapsulation: ViewEncapsulation.None,
})
export class Demo {
  protected readonly works = works
  protected readonly list = signal(works)
  protected readonly status = signal('What you want to see on Friday')
  private readonly heading = viewChild.required<ElementRef<HTMLHeadingElement>>('heading')
  private readonly confirm = injectConfirm()

  /** The button that was pressed is gone after this, so the focus moves to the heading. */
  protected change(next: typeof works, news: string) {
    this.list.set(next)
    this.status.set(news)
    this.heading().nativeElement.focus()
  }

  protected async remove(title: string) {
    if (await this.confirm({
      title: `Remove ${title}?`,
      text: 'You can put it back at any time.',
      yes: 'Remove',
      no: 'Keep it',
      danger: true,
    })) {
      this.change(this.list().filter(work => work.title !== title), `${title} is off your list.`)
    }
    else {
      this.status.set('Your list stays as it is.')
    }
  }
}
