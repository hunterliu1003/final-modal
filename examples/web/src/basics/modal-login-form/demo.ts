import html from './demo.html?raw'
import { signIn } from './members'
import './sign-in.css'

document.getElementById('app')!.innerHTML = html

const heading = document.querySelector('h1')!
const text = document.querySelector('main p')!
const opener = document.querySelector('main button')!
const modal = document.querySelector('final-modal')!
const form = document.querySelector('form')!
const [email, password] = form.querySelectorAll('input')
const problem = form.querySelector<HTMLElement>('[role="alert"]')!
const submit = form.querySelector('[type="submit"]')!

let member = ''
let attempt: AbortController | undefined

opener.addEventListener('click', () => member ? setMember('') : modal.show())

form.addEventListener('submit', async (event) => {
  event.preventDefault()
  if (submit.ariaDisabled === 'true')
    return
  attempt = new AbortController()
  const { signal } = attempt
  showState({ busy: true })
  try {
    await signIn(email.value, password.value)
    signal.throwIfAborted()
    setMember(email.value)
    modal.close()
  }
  catch (reason) {
    if (signal.aborted)
      return
    showState({ error: (reason as Error).message })
    email.focus()
  }
})

/** The form stays in the page: it starts over, and an answer that is still to come is not for it. */
modal.addEventListener('closed', () => {
  attempt?.abort()
  form.reset()
  showState({})
})

function setMember(address: string) {
  member = address
  heading.textContent = member ? 'Welcome back' : 'Members see it first'
  text.textContent = member ? `You are signed in as ${member}.` : 'New exhibitions open a day earlier for you.'
  opener.textContent = member ? 'Sign out' : 'Sign in'
}

function showState({ busy = false, error = '' }) {
  submit.ariaDisabled = `${busy}`
  submit.textContent = busy ? 'Signing in' : 'Sign in'
  problem.textContent = error
  problem.hidden = !error
  email.ariaInvalid = `${!!error}`
}
