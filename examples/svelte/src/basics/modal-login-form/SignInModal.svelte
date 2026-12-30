<script lang="ts">
  import { FinalModal } from '@final-modal/svelte'
  import { onDestroy } from 'svelte'
  import { signIn } from './members'
  import './sign-in.css'

  const { onSignedIn }: { onSignedIn: (email: string) => void } = $props()

  const id = $props.id()
  let emailField: HTMLInputElement | null
  let email = $state('')
  let password = $state('')
  let error = $state('')
  let busy = $state(false)

  /** Closed while the request is on its way, the form has nothing to tell any more. */
  let gone = false
  onDestroy(() => gone = true)

  async function submit(event: SubmitEvent) {
    event.preventDefault()
    if (busy)
      return
    busy = true
    error = ''
    try {
      await signIn(email, password)
      if (!gone)
        onSignedIn(email)
    }
    catch (reason) {
      busy = false
      error = (reason as Error).message
      emailField?.focus()
    }
  }
</script>

<FinalModal
  class="sign-in"
  overlayClass="sign-in__overlay"
  contentClass="sign-in__content"
  overlayTransition="sign-in"
  contentTransition="sign-in"
  focusTrap={{ initialFocus: () => emailField! }}
  aria-labelledby="{id}-title"
>
  {#snippet children({ close })}
    <form onsubmit={submit}>
      <div class="sign-in__header">
        <h2 id="{id}-title">Sign in to Atrium</h2>
        <button type="button" class="icon-button" aria-label="Close" onclick={close}>
          <i class="icon icon--x"></i>
        </button>
      </div>
      <p class="muted">Try any address and password. Only nobody@example.com fails.</p>
      <label class="field">
        <span>Email</span>
        <input bind:this={emailField} bind:value={email} type="email" required autocomplete="username" aria-invalid={!!error} aria-describedby="{id}-error">
      </label>
      {#if error}
        <p id="{id}-error" class="hint" role="alert">{error}</p>
      {/if}
      <label class="field">
        <span>Password</span>
        <input bind:value={password} type="password" required autocomplete="current-password">
      </label>
      <button type="submit" class="button button--primary" aria-disabled={busy}>{busy ? 'Signing in' : 'Sign in'}</button>
    </form>
  {/snippet}
</FinalModal>
