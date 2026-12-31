import { Component, input, signal } from '@angular/core'
import { copyText } from './copy'

@Component({
  selector: 'app-copy-button',
  host: { style: 'display: contents' },
  template: `
    <button type="button" class="button copy" [class.button--primary]="primary()" [attr.data-copied]="copied() || undefined" (click)="copy()">
      <span><i class="icon icon--copy"></i>{{ label() }}</span>
      <span><i class="icon icon--check"></i>Copied</span>
    </button>
    <span class="visually-hidden" role="status">{{ copied() ? 'Copied' : '' }}</span>
  `,
})
export class CopyButton {
  readonly text = input.required<string>()
  readonly label = input.required<string>()
  readonly primary = input(false)

  protected readonly copied = signal(false)
  private timer?: number

  protected async copy() {
    this.copied.set(await copyText(this.text()))
    clearTimeout(this.timer)
    this.timer = window.setTimeout(() => this.copied.set(false), 2000)
  }
}
