/** The stylesheet of core, put here by the build. */
declare const CORE_STYLES: string

/** Constructed, because a strict Content Security Policy refuses a `<style>` element. It only works in that document. */
export function sheetOf(text: string, { defaultView }: Document) {
  const sheet = new defaultView!.CSSStyleSheet()
  write(sheet, text)
  return sheet
}

/** jsdom has no `replaceSync()` before its version 27.1. */
export function write(sheet: CSSStyleSheet, text: string) {
  sheet.replaceSync?.(text)
}

/**
 * The page wins over all that is not important here, whatever its selectors are. The margin is important, because a page
 * often sets one on all children of a parent, as `space-y-4` of Tailwind CSS does.
 */
const MODAL_STYLES = `
:host {
  display: block;
  position: fixed;
  inset: 0;
  width: auto;
  height: auto;
  margin: 0 !important;
  padding: 0;
  border: 0;
  overflow: visible;
  color: inherit;
  background: none;
  pointer-events: auto;
}
:host([hidden]), [hidden] { display: none !important }
:host::backdrop { display: none !important }
slot { display: contents }
:host(:focus), ::slotted(:focus) { outline: none }
::slotted(.vfm-swiping) { transition-delay: 0s !important; transition-duration: 0s !important }
.vfm-swipe-banner-container { position: absolute; pointer-events: none }
${CORE_STYLES}`

/**
 * Without a box of its own, the element leaves no gap in the layout of the page. The animation is for WebKit: when the
 * part of the page around it is shown again, it renders no frame otherwise, and tells the observer only with the next one.
 */
const DIALOG_STYLES = `
:host { display: contents }
div { position: fixed; top: 0; left: 0; width: 1px; height: 1px; visibility: hidden; animation: shown 1ms }
@keyframes shown {}`

function sharedSheet(text: string) {
  const sheets = new WeakMap<Document, CSSStyleSheet>()
  return (document: Document) => {
    const sheet = sheets.get(document) ?? sheetOf(text, document)
    sheets.set(document, sheet)
    return sheet
  }
}

export const modalStyles = sharedSheet(MODAL_STYLES)
export const dialogStyles = sharedSheet(DIALOG_STYLES)
