import type { Product } from './bag'
import { Component, computed, input, ViewEncapsulation } from '@angular/core'
import { artImage } from '../../art'

@Component({
  selector: 'app-product-picture',
  host: { 'class': 'picture', '[class]': 'looks()' },
  template: `
    @for (work of product().works; track work.slug) {
      <img [src]="artImage(work.slug)" [style.--ratio]="work.width / work.height" alt="">
    }
  `,
  styleUrl: './product-picture.css',
  encapsulation: ViewEncapsulation.None,
})
export class ProductPicture {
  readonly product = input.required<Product>()

  protected readonly artImage = artImage
  protected readonly looks = computed(() => {
    const { kind, frame } = this.product()
    return frame ? [`picture--${kind}`, `picture--${frame}`] : [`picture--${kind}`]
  })
}
