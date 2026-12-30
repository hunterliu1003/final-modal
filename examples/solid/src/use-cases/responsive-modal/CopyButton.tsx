import type { JSX } from '@solidjs/web'
import { createEffect, createSignal } from 'solid-js'
import { copyText } from './copy'

interface CopyButtonProps {
  class?: JSX.ClassValue
  text: string
  label: string
}

export function CopyButton(props: CopyButtonProps) {
  /** Not compared, so that copying once more starts the time anew. */
  const [copied, setCopied] = createSignal(false, { equals: false })
  createEffect(copied, (copied) => {
    if (copied) {
      const timer = setTimeout(setCopied, 2000, false)
      return () => clearTimeout(timer)
    }
  })

  return (
    <>
      <button
        type="button"
        class={['button copy', props.class]}
        data-copied={copied() ? 'true' : undefined}
        onClick={async () => setCopied(await copyText(props.text))}
      >
        <span>
          <i class="icon icon--copy" />
          {props.label}
        </span>
        <span>
          <i class="icon icon--check" />
          Copied
        </span>
      </button>
      <span class="visually-hidden" role="status">{copied() ? 'Copied' : ''}</span>
    </>
  )
}
