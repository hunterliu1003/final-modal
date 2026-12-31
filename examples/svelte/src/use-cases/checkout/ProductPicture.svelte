<script lang="ts">
  import type { Product } from './bag'
  import { artImage } from '../../art'
  import './product-picture.css'

  const { product }: { product: Product } = $props()
</script>

<span class={['picture', `picture--${product.kind}`, product.frame && `picture--${product.frame}`]}>
  {#each product.works as work (work.slug)}
    <img src={artImage(work.slug)} alt="" style:--ratio={work.width / work.height}>
  {/each}
</span>
