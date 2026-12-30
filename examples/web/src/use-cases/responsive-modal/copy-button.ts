import { copyText } from './copy'

/** It copies its `value`, and the status after it tells a screen reader. */
export function makeCopyButton(button: HTMLButtonElement) {
  const status = button.nextElementSibling!
  let timer: ReturnType<typeof setTimeout>

  function setCopied(copied: boolean) {
    button.toggleAttribute('data-copied', copied)
    status.textContent = copied ? 'Copied' : ''
  }

  button.addEventListener('click', async () => {
    setCopied(await copyText(button.value))
    clearTimeout(timer)
    timer = setTimeout(setCopied, 2000, false)
  })
}
