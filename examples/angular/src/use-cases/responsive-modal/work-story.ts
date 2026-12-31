import { Component } from '@angular/core'
import { hunt, mysteries } from './data'

@Component({
  selector: 'app-work-story',
  host: { class: 'story' },
  template: `
    <ol>
      @for (chapter of hunt; track chapter.title) {
        <li>
          <h3 class="work-title">{{ chapter.title }}</h3>
          <p>{{ chapter.text }}</p>
        </li>
      }
    </ol>
    @for (mystery of mysteries; track mystery.title) {
      <div>
        <h3>{{ mystery.title }}</h3>
        <p>{{ mystery.text }}</p>
      </div>
    }
  `,
})
export class WorkStory {
  protected readonly hunt = hunt
  protected readonly mysteries = mysteries
}
