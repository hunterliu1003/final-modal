import type { Product } from './bag'
import { Component, computed, DestroyRef, inject, signal, ViewEncapsulation } from '@angular/core'
import { injectModal } from '@final-modal/angular'
import { bag, countOf } from './bag'
import { BagPanel } from './bag-panel'
import { items, money } from './checkout'
import { address, cards, charge, products, shipping } from './data'
import { PaymentPanel } from './payment-panel'
import { ProductPicture } from './product-picture'
import { SuccessPanel } from './success-panel'

@Component({
  selector: 'app-demo',
  imports: [BagPanel, ProductPicture],
  template: `
    <div class="shop">
      <header class="shop__bar">
        <span class="shop__name">Atrium</span>
        <button type="button" class="shop__bag" aria-haspopup="dialog" aria-label="Bag, {{ count() ? items(count()) : 'empty' }}" (click)="showBag.set(true)">
          <i class="icon icon--shopping-bag"></i>
          Bag
          @for (shown of count() ? [{ count: count() }] : []; track shown.count) {
            <span class="shop__count">{{ shown.count }}</span>
          }
        </button>
      </header>

      <main>
        <div class="shop__title">
          <h1>Museum shop</h1>
          <p class="muted">Prints from the collection, framed in our workshop. And one small hippo.</p>
        </div>
        <ul class="shop__products">
          @for (product of products; track product.id) {
            <li class="shop__product">
              <app-product-picture [product]="product" />
              <h2 class="work-title">{{ product.name }}</h2>
              <p class="muted">{{ product.note }}</p>
              <div class="shop__buy">
                <span>{{ money(product.price) }}</span>
                <button type="button" class="button" (click)="add(product)">
                  @if (added() === product) {
                    <i class="icon icon--check"></i>Added
                  }
                  @else {
                    Add to bag
                  }
                  <span class="visually-hidden">{{ product.name }}</span>
                </button>
              </div>
            </li>
          }
        </ul>
      </main>

      <p class="visually-hidden" role="status">
        @if (added(); as product) {
          {{ product.name }} added. {{ items(count()) }} in the bag.
        }
      </p>

      <app-bag-panel
        [(open)]="showBag"
        [lines]="lines()"
        [shipping]="shipping[0]!.price"
        (lineChanged)="bag.setQuantity($event.product, $event.quantity)"
        (checkOut)="checkOut()"
      />
    </div>
  `,
  styleUrl: './demo.css',
  encapsulation: ViewEncapsulation.None,
})
export class Demo {
  protected readonly products = products
  protected readonly shipping = shipping
  protected readonly bag = bag
  protected readonly items = items
  protected readonly money = money

  protected readonly lines = signal(bag.get())
  protected readonly count = computed(() => countOf(this.lines()))
  protected readonly showBag = signal(false)

  private readonly success = injectModal({ component: SuccessPanel })
  private readonly payment = injectModal({
    component: PaymentPanel,
    inputs: { address, shipping, cards, charge },
    outputs: {
      paid: order => this.success.open({ order }),
    },
  })

  constructor() {
    inject(DestroyRef).onDestroy(bag.subscribe(() => this.lines.set(bag.get())))
  }

  /** It keeps the lines that it opens with: the bag is empty before it has left. */
  protected checkOut() {
    this.payment.open({ lines: this.lines() })
  }

  protected readonly added = signal<Product | undefined>(undefined)
  private timer?: number

  protected add(product: Product) {
    bag.add(product)
    this.added.set(product)
    clearTimeout(this.timer)
    this.timer = window.setTimeout(() => this.added.set(undefined), 1600)
  }
}
