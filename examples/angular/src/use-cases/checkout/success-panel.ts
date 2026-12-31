import type { Order } from './checkout'
import { Component, inject, input, ViewEncapsulation } from '@angular/core'
import { FinalModals } from '@final-modal/angular'
import { arrival, money } from './checkout'
import { Panel } from './panel'
import { ProductPicture } from './product-picture'

@Component({
  selector: 'app-success-panel',
  imports: [Panel, ProductPicture],
  template: `
    <app-panel title="Order confirmed" (beforeClose)="modals.closeAll()">
      <ng-template #content>
        <div class="success" tabindex="0">
          <svg class="success__check" viewBox="0 0 64 64" aria-hidden="true">
            <circle cx="32" cy="32" r="30" pathLength="1" transform="rotate(-90 32 32)" />
            <path d="m20 33 8.5 8.5L45 24" pathLength="1" />
          </svg>
          <h3>Thank you, {{ order().address.name.split(' ')[0] }}</h3>
          <p>Order <strong>{{ order().number }}</strong> arrives on {{ arrival(order().shipping, 'long') }} at {{ order().address.street }}.</p>
          <div class="success__wall">
            @for (line of order().lines; track line.product.id) {
              <app-product-picture [product]="line.product" />
            }
          </div>
          <dl class="totals">
            @for (line of order().lines; track line.product.id) {
              <dt>{{ line.quantity > 1 ? line.quantity + ' × ' : '' }}<span class="work-title">{{ line.product.name }}</span></dt>
              <dd>{{ money(line.product.price * line.quantity) }}</dd>
            }
            <dt>{{ order().shipping.name }} shipping</dt>
            <dd>{{ money(order().shipping.price) }}</dd>
            <dt class="totals__sum">Total</dt>
            <dd class="totals__sum">{{ money(order().total) }}</dd>
          </dl>
        </div>
      </ng-template>

      <ng-template #footer>
        <button type="button" class="button button--primary" (click)="modals.closeAll()">Back to the shop</button>
      </ng-template>
    </app-panel>
  `,
  styleUrl: './checkout.css',
  encapsulation: ViewEncapsulation.None,
})
export class SuccessPanel {
  readonly order = input.required<Order>()

  /** However this panel is closed, the checkout is over, and the panels below go with it. */
  protected readonly modals = inject(FinalModals)
  protected readonly arrival = arrival
  protected readonly money = money
}
