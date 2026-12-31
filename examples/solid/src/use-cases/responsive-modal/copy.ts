/** Copies a text and tells whether that worked, also where the page may not use the clipboard, as in an iframe. */
export async function copyText(text: string) {
  try {
    await navigator.clipboard.writeText(text)
    return true
  }
  catch {
    /** What `execCommand` returns is false in Safari, even when it has copied. */
    let copied = false
    const onCopy = (event: ClipboardEvent) => {
      event.clipboardData!.setData('text/plain', text)
      event.preventDefault()
      copied = true
    }
    document.addEventListener('copy', onCopy)
    document.execCommand('copy')
    document.removeEventListener('copy', onCopy)
    return copied
  }
}
