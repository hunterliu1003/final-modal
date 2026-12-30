/** Puts each text into the elements that have its name in `data-text`. Only what is new: a screen reader says every change of a live region. */
export function setTexts(part: ParentNode, texts: Record<string, string>) {
  for (const [name, text] of Object.entries(texts)) {
    for (const element of part.querySelectorAll(`[data-text="${name}"]`)) {
      if (element.textContent !== text)
        element.textContent = text
    }
  }
}
