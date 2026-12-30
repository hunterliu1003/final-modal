import type { Type } from '@angular/core'
import { NgComponentOutlet } from '@angular/common'
import { Component, signal } from '@angular/core'
import { basics } from './basics'
import { demos } from './demos'
import { examples } from './examples'

const slug = new URLSearchParams(location.search).get('example')

@Component({
  selector: 'app-root',
  imports: [NgComponentOutlet],
  template: `
    @if (load) {
      <ng-container [ngComponentOutlet]="demo()" />
    }
    @else {
      <main class="index">
        <h1>Final Modal for Angular</h1>
        <ul>
          @for (example of examples; track example.slug) {
            <li>
              <a href="?example={{ example.slug }}">
                <strong>{{ example.title }}</strong>
                <span class="muted">{{ example.description }}</span>
              </a>
            </li>
          }
        </ul>
      </main>
    }
  `,
})
export class App {
  readonly examples = [...examples, ...basics]
  readonly load = Object.entries(demos).find(([name]) => name === slug)?.[1]
  readonly demo = signal<Type<unknown> | null>(null)

  constructor() {
    void this.load?.().then(({ Demo }) => this.demo.set(Demo))
  }
}
