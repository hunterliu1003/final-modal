import type { ElementRef, OnInit } from '@angular/core'
import type { List } from './data'
import { ApplicationRef, Component, inject, input, model, viewChildren } from '@angular/core'
import { artImage } from '../../art'

@Component({
  selector: 'app-save-work',
  host: { class: 'save', style: 'display: block' },
  template: `
    @for (list of lists(); track list.id) {
      <label class="save__list" [class.save__list--new]="$index >= oldCount">
        <img [src]="artImage(list.works.at(0) ?? work())" alt="">
        <span>
          {{ list.name }}
          <span class="muted">{{ list.works.length }} {{ list.works.length === 1 ? 'work' : 'works' }}</span>
        </span>
        <input
          #checkbox
          type="checkbox"
          class="checkbox icon--check"
          [checked]="list.works.includes(work())"
          (change)="save(list, $event.target.checked)"
        >
      </label>
    }
    <form class="save__new" (submit)="$event.preventDefault(); add(field)">
      <input #field aria-label="New list" placeholder="New list" autocomplete="off" enterkeyhint="done">
      <button type="submit" class="button">Add</button>
    </form>
  `,
})
export class SaveWork implements OnInit {
  readonly work = input.required<string>()
  readonly lists = model.required<List[]>()

  private readonly app = inject(ApplicationRef)
  private readonly checkboxes = viewChildren<ElementRef<HTMLInputElement>>('checkbox')
  protected readonly artImage = artImage
  protected oldCount = 0

  ngOnInit() {
    this.oldCount = this.lists().length
  }

  protected save(list: List, checked: boolean) {
    const works = checked ? [...list.works, this.work()] : list.works.filter(work => work !== this.work())
    this.lists.update(lists => lists.map(other => other === list ? { ...list, works } : other))
  }

  protected add(field: HTMLInputElement) {
    const name = field.value.trim()
    field.value = ''
    if (!name) {
      field.focus()
      return
    }
    this.lists.update(lists => [...lists, { id: lists.length, name, works: [this.work()] }])
    this.app.tick()
    /** Tells a screen reader what happened, and puts the keyboard of a phone away. */
    this.checkboxes().at(-1)!.nativeElement.focus()
  }
}
