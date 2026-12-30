<script lang="ts">
  import { useModal } from '@final-modal/svelte'
  import SignInModal from './SignInModal.svelte'

  let member = $state('')

  const modal = useModal({
    component: SignInModal,
    props: {
      onSignedIn(email) {
        member = email
        modal.close()
      },
    },
  })
</script>

<main class="stage">
  <h1>{member ? 'Welcome back' : 'Members see it first'}</h1>
  <p>{member ? `You are signed in as ${member}.` : 'New exhibitions open a day earlier for you.'}</p>
  <button type="button" class="button button--primary" onclick={() => member ? member = '' : modal.open()}>
    {member ? 'Sign out' : 'Sign in'}
  </button>
</main>
