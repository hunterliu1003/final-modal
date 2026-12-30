import type { FinalModalElement } from '@final-modal/web'

interface SaveWorkOptions {
  /** Whether it is in any list now. */
  onChange: (saved: boolean) => void
}

export function makeSaveWork(modal: FinalModalElement, { onChange }: SaveWorkOptions) {
  const lists = modal.querySelector('.save')!
  const template = lists.querySelector('template')!
  const form = lists.querySelector('form')!
  const input = form.querySelector('input')!

  lists.addEventListener('change', render)

  form.addEventListener('submit', (event) => {
    event.preventDefault()
    const name = input.value.trim()
    form.reset()
    if (!name) {
      input.focus()
      return
    }
    const list = document.importNode(template.content, true).firstElementChild!
    list.querySelector('span span')!.textContent = name
    form.before(list)
    render()
    /** Tells a screen reader what happened, and puts the keyboard of a phone away. */
    list.querySelector('input')!.focus()
  })

  /** It all stays in the page: the next time it opens, the field is empty and no list is new. */
  modal.addEventListener('closed', () => {
    form.reset()
    lists.querySelectorAll('.save__list--new').forEach(list => list.classList.remove('save__list--new'))
  })

  function render() {
    for (const list of lists.querySelectorAll<HTMLElement>('.save__list')) {
      const works = Number(list.dataset.others) + (list.querySelector('input')!.checked ? 1 : 0)
      list.querySelector('.muted')!.textContent = works === 1 ? '1 work' : `${works} works`
    }
    onChange(!!lists.querySelector(':checked'))
  }
}
