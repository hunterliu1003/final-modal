<script lang="ts">
  import { ModalsContainer, useModal } from '@final-modal/svelte'
  import ConfirmModal from './ConfirmModal.svelte'
  import PageBehind from './PageBehind.svelte'

  let answer = $state('none')

  const { open, close } = useModal({
    component: ConfirmModal,
    defaultOpen: true,
    props: {
      onAnswer(given) {
        answer = given
        void close()
      },
    },
  })
</script>

<PageBehind onOpen={open}>Your answer: {answer}</PageBehind>
<ModalsContainer />
