import { Component, signal } from '@angular/core'
import { injectModal } from '@final-modal/angular'
import { SignInModal } from './sign-in-modal'

@Component({
  selector: 'app-demo',
  template: `
    <main class="stage">
      <h1>{{ member() ? 'Welcome back' : 'Members see it first' }}</h1>
      <p>{{ member() ? 'You are signed in as ' + member() + '.' : 'New exhibitions open a day earlier for you.' }}</p>
      <button type="button" class="button button--primary" (click)="member() ? member.set('') : modal.open()">
        {{ member() ? 'Sign out' : 'Sign in' }}
      </button>
    </main>
  `,
})
export class Demo {
  protected readonly member = signal('')

  protected readonly modal = injectModal({
    component: SignInModal,
    outputs: {
      signedIn: (email) => {
        this.member.set(email)
        this.modal.close()
      },
    },
  })
}
