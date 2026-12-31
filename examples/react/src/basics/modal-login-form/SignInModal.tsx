import type { SubmitEvent } from 'react'
import { FinalModal } from '@final-modal/react'
import { useId, useRef, useState } from 'react'
import { signIn } from './members'
import './sign-in.css'

export function SignInModal({ onSignedIn }: { onSignedIn: (email: string) => void }) {
  const id = useId()
  const emailField = useRef<HTMLInputElement>(null)
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  async function submit(event: SubmitEvent) {
    event.preventDefault()
    if (busy)
      return
    setBusy(true)
    setError('')
    try {
      await signIn(email, password)
      /** Closed meanwhile, the form is gone, and its answer with it. */
      if (emailField.current)
        onSignedIn(email)
    }
    catch (reason) {
      setBusy(false)
      setError((reason as Error).message)
      emailField.current?.focus()
    }
  }

  return (
    <FinalModal
      className="sign-in"
      overlayClassName="sign-in__overlay"
      contentClassName="sign-in__content"
      overlayTransition="sign-in"
      contentTransition="sign-in"
      focusTrap={{ initialFocus: () => emailField.current! }}
      aria-labelledby={`${id}-title`}
    >
      {({ close }) => (
        <form onSubmit={submit}>
          <div className="sign-in__header">
            <h2 id={`${id}-title`}>Sign in to Atrium</h2>
            <button type="button" className="icon-button" aria-label="Close" onClick={close}>
              <i className="icon icon--x" />
            </button>
          </div>
          <p className="muted">Try any address and password. Only nobody@example.com fails.</p>
          <label className="field">
            <span>Email</span>
            <input
              ref={emailField}
              type="email"
              required
              autoComplete="username"
              aria-invalid={!!error}
              aria-describedby={`${id}-error`}
              value={email}
              onChange={event => setEmail(event.target.value)}
            />
          </label>
          {error && <p id={`${id}-error`} className="hint" role="alert">{error}</p>}
          <label className="field">
            <span>Password</span>
            <input
              type="password"
              required
              autoComplete="current-password"
              value={password}
              onChange={event => setPassword(event.target.value)}
            />
          </label>
          <button type="submit" className="button button--primary" aria-disabled={busy}>
            {busy ? 'Signing in' : 'Sign in'}
          </button>
        </form>
      )}
    </FinalModal>
  )
}
