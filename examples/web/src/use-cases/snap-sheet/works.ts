import type { Artwork } from '../../art'
import { artImage } from '../../art'
import { collection } from './data'
import { rooms } from './plan'

interface WorksOptions {
  onChoose: (work: Artwork) => void
}

/** Lists the works by room, or tells about one of them. */
export function makeWorks(list: HTMLElement, { onChoose }: WorksOptions) {
  const [roomTemplate, workTemplate, detailsTemplate] = list.querySelectorAll('template')
  let details: HTMLElement | undefined
  let shown: Artwork | undefined

  /** They all stay in the page: a work that has the focus keeps it when more rooms are listed. */
  const sections = collection.map(({ room, works }) => {
    const section = document.importNode(roomTemplate.content, true).firstElementChild as HTMLElement
    const heading = section.querySelector('h3')!
    section.ariaLabel = room
    heading.textContent = room
    section.querySelector('ul')!.append(...works.map(createRow))
    list.append(section)
    return { room, section, heading }
  })

  function createRow(work: Artwork) {
    const row = document.importNode(workTemplate.content, true)
    const button = row.querySelector('button')!
    const image = row.querySelector('img')!
    button.id = `work-${work.slug}`
    button.addEventListener('click', () => onChoose(work))
    image.src = artImage(work.slug)
    image.style.background = work.color
    row.querySelector('.work-title')!.textContent = work.title
    row.querySelector('.muted')!.textContent = work.artist
    return row
  }

  function createDetails({ slug, title, width, height, color, note, medium, size, room }: Artwork) {
    const details = document.importNode(detailsTemplate.content, true).firstElementChild as HTMLElement
    const image = details.querySelector('img')!
    const { through } = rooms.find(({ name }) => name === room)!
    Object.assign(image, { src: artImage(slug, 1400), alt: title, width, height })
    image.style.background = `${color} center / cover url(${artImage(slug)})`
    details.querySelector('p')!.textContent = note
    const facts = [medium, size, ['Entrance', ...through, room].join(', ')]
    details.querySelectorAll('dd').forEach((fact, i) => fact.textContent = facts[i])
    return details
  }

  return {
    show(room?: string, work?: Artwork) {
      for (const { room: name, section, heading } of sections) {
        section.hidden = !!work || (!!room && name !== room)
        if (room)
          heading.remove()
        else
          section.prepend(heading)
      }
      if (work === shown)
        return
      shown = work
      details?.remove()
      if (!work)
        return
      details = createDetails(work)
      list.append(details)
      /** However far the list was scrolled. */
      list.scrollTop = 0
    },
  }
}
