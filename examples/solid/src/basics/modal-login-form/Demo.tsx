import { useModal } from '@final-modal/solid'
import { createSignal } from 'solid-js'
import { SignInModal } from './SignInModal'

export default function Demo() {
  const [member, setMember] = createSignal('')

  const { open, close } = useModal({
    component: SignInModal,
    props: {
      onSignedIn(email) {
        setMember(email)
        close()
      },
    },
  })

  return (
    <main class="stage">
      <h1>{member() ? 'Welcome back' : 'Members see it first'}</h1>
      <p>{member() ? `You are signed in as ${member()}.` : 'New exhibitions open a day earlier for you.'}</p>
      <button type="button" class="button button--primary" onClick={() => member() ? setMember('') : open()}>
        {member() ? 'Sign out' : 'Sign in'}
      </button>
    </main>
  )
}
