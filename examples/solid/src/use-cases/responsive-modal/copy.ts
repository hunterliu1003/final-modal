/** Copies a text and tells whether that worked, also where the page may not use the clipboard, as in an iframe. */
export async function copyText(text: string) {
  try {
    await navigator.clipboard.writeText(text)
    return true
  }
  catch {
    const onCopy = (event: ClipboardEvent) => {
      event.clipboardData!.setData('text/plain', text)
      event.preventDefault()
    }
    document.addEventListener('copy', onCopy)
    const copied = document.execCommand('copy')
    document.removeEventListener('copy', onCopy)
    return copied
  }
}
