import { Component, DestroyRef, inject, output, signal, ViewEncapsulation } from '@angular/core'
import { FinalModal, FinalModalContent } from '@final-modal/angular'
import { signIn } from './members'

let count = 0

@Component({
  selector: 'app-sign-in-modal',
  imports: [FinalModal, FinalModalContent],
  template: `
    <final-modal
      class="sign-in"
      overlayClass="sign-in__overlay"
      contentClass="sign-in__content"
      overlayTransition="sign-in"
      contentTransition="sign-in"
      [focusTrap]="{ initialFocus: 'input' }"
      aria-labelledby="{{ id }}-title"
    >
      <form *finalModalContent="let close" (submit)="submit($event, emailField)">
        <div class="sign-in__header">
          <h2 id="{{ id }}-title">Sign in to Atrium</h2>
          <button type="button" class="icon-button" aria-label="Close" (click)="close()">
            <i class="icon icon--x"></i>
          </button>
        </div>
        <p class="muted">Try any address and password. Only nobody@example.com fails.</p>
        <label class="field">
          <span>Email</span>
          <input
            #emailField
            type="email"
            required
            autocomplete="username"
            [aria-invalid]="!!error()"
            aria-describedby="{{ id }}-error"
            [value]="email()"
            (input)="email.set($event.target.value)"
          >
        </label>
        @if (error()) {
          <p id="{{ id }}-error" class="hint" role="alert">{{ error() }}</p>
        }
        <label class="field">
          <span>Password</span>
          <input type="password" required autocomplete="current-password" [value]="password()" (input)="password.set($event.target.value)">
        </label>
        <button type="submit" class="button button--primary" [aria-disabled]="busy()">{{ busy() ? 'Signing in' : 'Sign in' }}</button>
      </form>
    </final-modal>
  `,
  styleUrl: './sign-in.css',
  encapsulation: ViewEncapsulation.None,
})
export class SignInModal {
  readonly signedIn = output<string>()

  private readonly destroyRef = inject(DestroyRef)
  protected readonly id = `sign-in-${++count}`
  protected readonly email = signal('')
  protected readonly password = signal('')
  protected readonly error = signal('')
  protected readonly busy = signal(false)

  protected async submit(event: SubmitEvent, emailField: HTMLInputElement) {
    event.preventDefault()
    if (this.busy())
      return
    this.busy.set(true)
    this.error.set('')
    try {
      await signIn(this.email(), this.password())
      /** Closed meanwhile, the form is gone, and its answer with it. */
      if (!this.destroyRef.destroyed)
        this.signedIn.emit(this.email())
    }
    catch (reason) {
      this.busy.set(false)
      this.error.set((reason as Error).message)
      emailField.focus()
    }
  }
}
