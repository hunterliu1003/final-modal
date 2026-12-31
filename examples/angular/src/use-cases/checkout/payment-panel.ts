import type { ElementRef } from '@angular/core'
import type { BagLine } from './bag'
import type { Address, Card, Order, Payment, Shipping } from './checkout'
import { ApplicationRef, Component, computed, DestroyRef, inject, input, linkedSignal, output, signal, viewChild, ViewEncapsulation } from '@angular/core'
import { showField } from '../../lib/show-field'
import { subtotalOf } from './bag'
import { arrival, money } from './checkout'
import { Panel } from './panel'

let count = 0

@Component({
  selector: 'app-payment-panel',
  imports: [Panel],
  template: `
    <app-panel title="Payment" [busy]="paying()" [status]="paying() ? 'Paying. One moment, please.' : ''">
      <ng-template #content>
        <form #form [id]="id" class="payment" [tabindex]="paying() ? 0 : -1" (submit)="$event.preventDefault(); pay(form)" (focusin)="showField($event)">
          <fieldset [disabled]="paying()">
            <legend>Send to</legend>
            <div class="payment__fields">
              <label class="field payment__wide">
                <span>Name</span>
                <input name="name" required autocomplete="name" [value]="address().name" (change)="trim($event.target)">
              </label>
              <label class="field payment__wide">
                <span>Street</span>
                <input name="street" required autocomplete="address-line1" [value]="address().street" (change)="trim($event.target)">
              </label>
              <label class="field">
                <span>City</span>
                <input name="city" required autocomplete="address-level2" [value]="address().city" (change)="trim($event.target)">
              </label>
              <label class="field">
                <span>Postcode</span>
                <input name="postcode" required autocomplete="postal-code" [value]="address().postcode" (change)="trim($event.target)">
              </label>
            </div>
          </fieldset>

          <fieldset [disabled]="paying()">
            <legend>Shipping</legend>
            <div class="payment__fields">
              @for (option of shipping(); track option.name) {
                <label class="choice">
                  <input type="radio" name="{{ id }}-shipping" [checked]="option === speed()" (change)="speed.set(option)">
                  <span>{{ option.name }}</span>
                  <span>{{ money(option.price) }}</span>
                  <small>By {{ arrival(option, 'short') }}</small>
                </label>
              }
            </div>
          </fieldset>

          <fieldset [disabled]="paying()">
            <legend>Pay with</legend>
            <div class="payment__fields">
              @for (option of cards(); track option.ending) {
                <label class="choice">
                  <input type="radio" name="{{ id }}-card" [checked]="option === card()" (change)="card.set(option); problem.set('')">
                  <img [src]="option.image" alt="">
                  <span>Test card {{ option.ending }}</span>
                  <small>{{ option.hint }}</small>
                </label>
              }
            </div>
            <p #alert class="payment__problem" role="alert">{{ problem() }}</p>
          </fieldset>
        </form>
      </ng-template>

      <ng-template #footer>
        <button #payButton type="submit" [attr.form]="id" class="button button--primary" [aria-disabled]="paying()">
          @if (paying()) {
            <i class="payment__spinner"></i>Paying
          }
          @else {
            Pay {{ money(total()) }}
          }
        </button>
        <p class="payment__demo">Demo: nothing is charged</p>
      </ng-template>
    </app-panel>
  `,
  styleUrl: './checkout.css',
  encapsulation: ViewEncapsulation.None,
})
export class PaymentPanel {
  readonly lines = input.required<readonly BagLine[]>()
  readonly address = input.required<Address>()
  readonly shipping = input.required<Shipping[]>()
  readonly cards = input.required<Card[]>()
  /** Rejects with what to tell when the card is declined. */
  readonly charge = input.required<(payment: Payment) => Promise<Order>>()
  readonly paid = output<Order>()

  private readonly app = inject(ApplicationRef)
  private readonly destroyRef = inject(DestroyRef)
  private readonly payButton = viewChild.required<ElementRef<HTMLElement>>('payButton')
  private readonly alert = viewChild<ElementRef<HTMLElement>>('alert')
  protected readonly arrival = arrival
  protected readonly money = money
  protected readonly showField = showField
  protected readonly id = `payment-${++count}`

  /** By their names: the next answer of a server brings the same options as new objects. */
  protected readonly speed = linkedSignal<Shipping[], Shipping>({
    source: this.shipping,
    computation: (options, last) => options.find(({ name }) => name === last?.value.name) ?? options[0]!,
  })

  protected readonly card = linkedSignal<Card[], Card>({
    source: this.cards,
    computation: (options, last) => options.find(({ ending }) => ending === last?.value.ending) ?? options[0]!,
  })

  protected readonly total = computed(() => subtotalOf(this.lines()) + this.speed().price)

  /** Meanwhile everything in the form is disabled, and a keyboard scrolls it by the form itself. */
  protected readonly paying = signal(false)
  protected readonly problem = signal('')

  /** A blank is no address, but would do for `required`. */
  protected trim(field: HTMLInputElement) {
    field.value = field.value.trim()
  }

  protected async pay(form: HTMLFormElement) {
    if (this.paying())
      return
    const entered = new FormData(form)
    const text = (name: keyof Address) => String(entered.get(name))
    /** What gets disabled loses the focus, and a screen reader its place. */
    this.payButton().nativeElement.focus()
    this.paying.set(true)
    this.problem.set('')
    try {
      const order = await this.charge()({
        lines: this.lines(),
        address: { name: text('name'), street: text('street'), city: text('city'), postcode: text('postcode') },
        shipping: this.speed(),
        card: this.card(),
        total: this.total(),
      })
      /** Somebody may have left the page meanwhile. */
      if (!this.destroyRef.destroyed)
        this.paid.emit(order)
    }
    catch (error) {
      this.problem.set((error as Error).message)
      this.app.tick()
      this.alert()?.nativeElement.scrollIntoView({ block: 'nearest' })
    }
    finally {
      this.paying.set(false)
    }
  }
}
