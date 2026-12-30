import type { CSSProperties } from 'react'
import type { Product } from './bag'
import { artImage } from '../../art'
import './product-picture.css'

export function ProductPicture({ product: { kind, frame, works } }: { product: Product }) {
  return (
    <span className={`picture picture--${kind} ${frame ? `picture--${frame}` : ''}`}>
      {works.map(work => (
        <img key={work.slug} src={artImage(work.slug)} style={{ '--ratio': work.width / work.height } as CSSProperties} alt="" />
      ))}
    </span>
  )
}
