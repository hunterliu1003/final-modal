import type { ElementRef } from '@angular/core'
import type { BagLine } from './bag'
import { ApplicationRef, Component, computed, DestroyRef, inject, input, model, output, viewChild, ViewEncapsulation } from '@angular/core'
import { countOf, subtotalOf } from './bag'
import { items, money } from './checkout'
import { collapse } from './motion'
import { Panel } from './panel'
import { ProductPicture } from './product-picture'

@Component({
  selector: 'app-bag-panel',
  imports: [Panel, ProductPicture],
  template: `
    <app-panel [(open)]="open" title="Your bag" [status]="status()">
      <ng-template #content>
        @if (lines().length) {
          <ul class="bag__lines">
            @for (line of lines(); track line.product.id) {
              <li #item class="bag__line">
                <app-product-picture [product]="line.product" />
                <h3 class="work-title">{{ line.product.name }}</h3>
                <span>{{ money(line.product.price * line.quantity) }}</span>
                <p>{{ line.product.note }}</p>
                <div class="stepper" role="group" aria-label="Quantity of {{ line.product.name }}">
                  <button type="button" aria-label="One less" [aria-disabled]="line.quantity === 1" (click)="add(-1, line)">
                    <i class="icon icon--minus"></i>
                  </button>
                  <span>{{ line.quantity }}</span>
                  <button type="button" aria-label="One more" (click)="add(1, line)">
                    <i class="icon icon--plus"></i>
                  </button>
                </div>
                <button type="button" class="bag__remove" aria-label="Remove {{ line.product.name }}" (click)="remove(line, item)">Remove</button>
              </li>
            }
          </ul>
        }
        @else {
          <div class="bag__empty">
            <span class="picture picture--print picture--oak"><span style="--ratio: 1.4"></span></span>
            <h3 class="work-title">Still Life with Nothing</h3>
            <p class="muted">Your bag is empty.</p>
            <button #leave type="button" class="button" (click)="open.set(false)">Look around</button>
          </div>
        }
      </ng-template>

      @if (lines().length) {
        <ng-template #footer>
          <dl class="totals">
            <dt>Subtotal</dt>
            <dd>{{ money(subtotal()) }}</dd>
            <dt>Shipping</dt>
            <dd>{{ money(shipping()) }}</dd>
            <dt class="totals__sum">Total</dt>
            <dd class="totals__sum">{{ money(subtotal() + shipping()) }}</dd>
          </dl>
          <button type="button" class="button button--primary" (click)="removing || checkOut.emit()">Check out</button>
        </ng-template>
      }
    </app-panel>
  `,
  styleUrl: './checkout.css',
  encapsulation: ViewEncapsulation.None,
})
export class BagPanel {
  readonly lines = input.required<readonly BagLine[]>()
  /** In cents. */
  readonly shipping = input.required<number>()
  readonly open = model<boolean>()
  /** A line with its new quantity, 0 to take it out of the bag. */
  readonly lineChanged = output<BagLine>()
  readonly checkOut = output()

  private readonly app = inject(ApplicationRef)
  private readonly destroyRef = inject(DestroyRef)
  private readonly leave = viewChild<ElementRef<HTMLElement>>('leave')
  protected readonly money = money
  protected readonly subtotal = computed(() => subtotalOf(this.lines()))
  protected readonly status = computed(() => {
    const lines = this.lines()
    return lines.length ? `${items(countOf(lines))}, ${money(this.subtotal())}` : 'Your bag is empty.'
  })

  protected add(count: number, { product, quantity }: BagLine) {
    if (quantity + count > 0)
      this.lineChanged.emit({ product, quantity: quantity + count })
  }

  /** The line folds before it leaves the bag. Until then nobody checks out, and a double click does not take the next line along. */
  protected removing = false

  protected async remove({ product }: BagLine, line: HTMLElement) {
    if (this.removing)
      return
    this.removing = true
    const neighbor = line.nextElementSibling ?? line.previousElementSibling
    /** The focus would leave the panel together with the button. */
    neighbor?.querySelector<HTMLElement>('.bag__remove')!.focus()
    await collapse(line)
    this.removing = false
    /** Somebody may have left the page meanwhile. */
    if (this.destroyRef.destroyed)
      return
    this.lineChanged.emit({ product, quantity: 0 })
    this.app.tick()
    this.leave()?.nativeElement.focus()
  }
}
