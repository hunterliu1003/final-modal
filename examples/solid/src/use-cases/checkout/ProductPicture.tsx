import type { Product } from './bag'
import { For } from 'solid-js'
import { artImage } from '../../art'
import './product-picture.css'

export function ProductPicture(props: { product: Product }) {
  return (
    <span class={['picture', `picture--${props.product.kind}`, props.product.frame && `picture--${props.product.frame}`]}>
      <For each={props.product.works}>
        {work => <img src={artImage(work.slug)} alt="" style={{ '--ratio': work.width / work.height }} />}
      </For>
    </span>
  )
}
