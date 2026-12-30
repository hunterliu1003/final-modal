import type { ContentNode, Name } from '../../../shared/fixture'
import { afterNextRender, Component, computed, Directive, ElementRef, forwardRef, inject, input } from '@angular/core'
import { FIXTURE, HOST } from './fixture'
import { NamedDialog, NamedModal } from './named'

@Directive({ selector: '[focusOnMount]' })
class FocusOnMount {
  readonly focusOnMount = input<boolean>()

  constructor() {
    const element: HTMLElement = inject(ElementRef).nativeElement
    afterNextRender(() => {
      if (this.focusOnMount())
        element.focus()
    })
  }
}

@Component({
  selector: 'node-list',
  imports: [FocusOnMount],
  host: HOST,
  template: `
    @for (node of nodes(); track node.id ?? $index) {
      @switch (node.tag) {
        @case ('button') {
          <button [attr.id]="node.id" [attr.type]="node.value ? null : 'button'" [attr.value]="node.value" (click)="node.onClick?.(close())">{{ node.text }}</button>
        }
        @case ('input') {
          <input [attr.id]="node.id" [attr.type]="node.type" [attr.value]="node.value" [focusOnMount]="node.focusOnMount" (keydown)="node.onKeydown?.($event)">
        }
        @case ('p') {
          <p [attr.id]="node.id">{{ node.text }}</p>
        }
        @case ('div') {
          <div [attr.id]="node.id" [attr.class]="node.class" (mousedown)="node.onMousedown?.($event)">
            {{ node.text }}<node-list [nodes]="node.children ?? []" [close]="close()" />
          </div>
        }
        @case ('form') {
          <form [attr.method]="node.method"><node-list [nodes]="node.children ?? []" [close]="close()" /></form>
        }
      }
    }
  `,
})
export class NodeList {
  readonly nodes = input.required<ContentNode[]>()
  readonly close = input.required<() => void>()
}

@Component({
  selector: 'modal-content',
  imports: [NodeList, forwardRef(() => NamedModal), forwardRef(() => NamedDialog)],
  host: HOST,
  template: `
    <node-list [nodes]="nodes()" [close]="close()" />
    @if (name() === 'a' && config.inside === 'b-in-a') {
      <named-modal name="b" />
    }
    @if (name() === 'd' && config.inside === 'e-in-d') {
      <named-dialog name="e" />
    }
    @if (name() === 'a' && config.dialogInside) {
      <named-dialog name="d" />
    }
  `,
})
export class ModalContent {
  readonly name = input.required<Name>()
  readonly close = input.required<() => void>()
  readonly text = input<string>()
  private readonly fixture = inject(FIXTURE)
  protected readonly config = this.fixture.config
  protected readonly nodes = computed(() => this.fixture.content(this.name(), this.text()))
}
