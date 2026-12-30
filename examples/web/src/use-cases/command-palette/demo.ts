import type { FinalModalElement } from '@final-modal/web'
import type { Command } from './commands'
import type { Sorting } from './data'
import { artImage, artwork, artworks } from '../../art'
import { makeCommandPalette } from './command-palette'
import paletteHtml from './command-palette.html?raw'
import { commandsFor, shortcut, sortings, sortWorks } from './data'
import html from './demo.html?raw'
import './demo.css'

document.getElementById('app')!.innerHTML = html + paletteHtml

const count = document.querySelector('.collection__title span')!
const list = document.querySelector('.collection__works')!
const template = list.querySelector('template')!
const status = document.querySelector('.collection__status')!
const palette = document.querySelector<FinalModalElement>('#palette')!
let selected: string | undefined

const items = new Map(artworks.map(({ slug, color, title, artist, room }) => {
  const item = document.importNode(template.content, true).firstElementChild!
  const button = item.querySelector('button')!
  const image = item.querySelector('img')!
  const lines = item.querySelectorAll('span')
  button.id = slug
  button.addEventListener('click', () => select(slug))
  image.src = artImage(slug)
  image.style.background = color
  lines[0].textContent = title
  lines[1].textContent = artist
  lines[2].textContent = room
  return [slug, item]
}))

document.querySelector('.collection__search kbd')!.textContent = shortcut
sort('title')
makeCommandPalette(palette, { getGroups: () => commandsFor(selected), onRun: run })

window.addEventListener('keydown', (event) => {
  if (event.key.toLowerCase() === 'k' && (event.metaKey || event.ctrlKey) && !event.shiftKey && !event.altKey) {
    event.preventDefault()
    palette.show()
  }
})

function run({ id, label }: Command) {
  const [action, value] = id.split(':')
  if (action === 'select') {
    select(value)
    say(`Selected ${label}`)
  }
  else if (action === 'sort') {
    sort(value as Sorting)
    say(`Sorted by ${label.toLowerCase()}`)
  }
  else if (action === 'theme') {
    document.documentElement.dataset.theme = value
    say(`Theme: ${label.toLowerCase()}`)
  }
  else if (action === 'move') {
    items.get(selected!)!.querySelector('.muted')!.textContent = value
    say(`Moved ${artwork(selected!).title} to ${label}`)
  }
  else if (action === 'favorite') {
    say(`Added ${artwork(selected!).title} to favorites`)
  }
}

function select(slug: string) {
  selected = slug
  list.querySelectorAll('button').forEach(button => button.ariaPressed = `${button.id === slug}`)
}

function sort(sorting: Sorting) {
  list.replaceChildren(...sortWorks(artworks, sorting).map(({ slug }) => items.get(slug)!))
  count.textContent = `${artworks.length} works, by ${sortings[sorting].toLowerCase()}`
}

function say(text: string) {
  /** A new element for each: that is how the same text is said once more. */
  const message = document.createElement('p')
  message.className = 'collection__message'
  message.textContent = text
  status.replaceChildren(message)
  setTimeout(() => message.remove(), 4000)
}
