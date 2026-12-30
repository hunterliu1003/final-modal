export const FRAMEWORKS = ['vue', 'react', 'svelte', 'solid', 'angular', 'web']

/** Each framework puts a modal and a native dialog on the page. Both hold a button for every modal and dialog there. */
export const NAMES = FRAMEWORKS.flatMap(framework => [framework, `${framework}-dialog`])

/** By an event of the page, because `modalId` belongs to one framework. */
export function ask(what: string) {
  dispatchEvent(new CustomEvent('ask', { detail: what }))
}

export function answer(actions: Record<string, () => void>) {
  addEventListener('ask', event => actions[(event as CustomEvent<string>).detail]?.())
}
