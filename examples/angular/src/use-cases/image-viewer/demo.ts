import { Component, signal, ViewEncapsulation } from '@angular/core'
import { thumbnail, works } from './data'
import { Viewer } from './viewer'

@Component({
  selector: 'app-demo',
  imports: [Viewer],
  template: `
    <main class="room">
      <header class="room__text">
        <p class="room__museum">Atrium</p>
        <h1>Weather</h1>
        <p class="room__intro">Wind over Suruga, rain on Shin-Ōhashi Bridge, the heat of a harvest, and a few rooms to wait it out.</p>
      </header>
      <ul class="room__wall">
        @for (work of works; track work.slug) {
          <li [style.--ratio]="work.width / work.height">
            <button [id]="work.slug" type="button" (click)="show($index)">
              <img [src]="work.small" [alt]="work.title" [width]="work.width" [height]="work.height" [style.background]="work.color" draggable="false">
            </button>
          </li>
        }
      </ul>
    </main>

    <app-viewer [(open)]="open" [(index)]="index" [images]="works" [thumbnail]="thumbnail">
      <ng-template let-work>
        <h2 class="work-title label__title">{{ work.title }}</h2>
        <p class="label__artist"><b>{{ work.artist }}</b>, <span>{{ work.date }}</span></p>
        <p class="label__about">{{ work.medium }}<br>{{ work.size }}</p>
        <p class="label__note">{{ work.note }}</p>
      </ng-template>
    </app-viewer>
  `,
  styleUrl: './demo.css',
  encapsulation: ViewEncapsulation.None,
})
export class Demo {
  protected readonly works = works
  protected readonly thumbnail = thumbnail
  protected readonly open = signal(false)
  protected readonly index = signal(0)

  protected show(index: number) {
    this.index.set(index)
    this.open.set(true)
  }
}
