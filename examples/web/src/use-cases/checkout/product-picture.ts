import type { Product } from './bag'
import { artImage } from '../../art'
import './product-picture.css'

export function createProductPicture({ kind, frame, works }: Product) {
  const picture = document.createElement('span')
  picture.classList.add('picture', `picture--${kind}`)
  if (frame)
    picture.classList.add(`picture--${frame}`)
  for (const { slug, width, height } of works) {
    const image = document.createElement('img')
    image.src = artImage(slug)
    image.alt = ''
    image.style.setProperty('--ratio', `${width / height}`)
    picture.append(image)
  }
  return picture
}
