import { FinalModal } from '@final-modal/solid'
import { createSignal, createUniqueId, Show } from 'solid-js'
import { signIn } from './members'
import './sign-in.css'

export function SignInModal(props: { onSignedIn: (email: string) => void }) {
  const id = createUniqueId()
  let emailField!: HTMLInputElement
  let passwordField!: HTMLInputElement
  const [error, setError] = createSignal('')
  const [busy, setBusy] = createSignal(false)

  async function submit(event: SubmitEvent) {
    event.preventDefault()
    if (busy())
      return
    setBusy(true)
    setError('')
    try {
      const email = emailField.value
      await signIn(email, passwordField.value)
      /** Closed meanwhile, the form is gone, and its answer with it. */
      if (emailField.isConnected)
        props.onSignedIn(email)
    }
    catch (reason) {
      setBusy(false)
      setError((reason as Error).message)
      emailField.focus()
    }
  }

  return (
    <FinalModal
      class="sign-in"
      overlayClass="sign-in__overlay"
      contentClass="sign-in__content"
      overlayTransition="sign-in"
      contentTransition="sign-in"
      focusTrap={{ initialFocus: () => emailField }}
      aria-labelledby={`${id}-title`}
    >
      {({ close }) => (
        <form onSubmit={submit}>
          <div class="sign-in__header">
            <h2 id={`${id}-title`}>Sign in to Atrium</h2>
            <button type="button" class="icon-button" aria-label="Close" onClick={close}>
              <i class="icon icon--x" />
            </button>
          </div>
          <p class="muted">Try any address and password. Only nobody@example.com fails.</p>
          <label class="field">
            <span>Email</span>
            <input
              ref={emailField}
              type="email"
              required
              autocomplete="username"
              aria-invalid={error() ? 'true' : 'false'}
              aria-describedby={`${id}-error`}
            />
          </label>
          <Show when={error()}>
            <p id={`${id}-error`} class="hint" role="alert">{error()}</p>
          </Show>
          <label class="field">
            <span>Password</span>
            <input ref={passwordField} type="password" required autocomplete="current-password" />
          </label>
          <button type="submit" class="button button--primary" aria-disabled={busy() ? 'true' : 'false'}>
            {busy() ? 'Signing in' : 'Sign in'}
          </button>
        </form>
      )}
    </FinalModal>
  )
}
