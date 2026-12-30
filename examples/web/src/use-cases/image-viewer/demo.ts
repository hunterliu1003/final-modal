import type { Work } from './data'
import { works } from './data'
import html from './demo.html?raw'
import { makeViewer } from './viewer'
import viewerHtml from './viewer.html?raw'
import './demo.css'

document.getElementById('app')!.innerHTML = html + viewerHtml

const wall = document.querySelector('.room__wall')!
const thumbnailTemplate = wall.querySelector('template')!
const strip = document.querySelector('.viewer__strip')!
const slideTemplate = strip.querySelector('template')!

for (const work of works) {
  const { title, alt, small, large, width, height, color } = work

  const item = document.importNode(thumbnailTemplate.content, true)
  item.querySelector('li')!.style.setProperty('--ratio', `${width / height}`)
  const thumbnail = item.querySelector('img')!
  Object.assign(thumbnail, { src: small, alt: title, width, height })
  thumbnail.style.background = color
  wall.append(item)

  const slide = document.importNode(slideTemplate.content, true)
  const figure = slide.querySelector('figure')!
  figure.style.cssText = `--width: ${width}; --height: ${height}; --color: ${color}`
  figure.dataset.large = large
  Object.assign(figure.querySelector('img')!, { src: small, alt })
  for (const element of figure.querySelectorAll<HTMLElement>('[data-text]'))
    element.textContent = `${work[element.dataset.text as keyof Work]}`
  strip.append(slide)
}

makeViewer(document.querySelector('final-modal')!, document.querySelectorAll('.room__wall button'))
