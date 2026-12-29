<script setup lang="ts">
import type { Product } from './bag'
import { artImage } from '../../art'
import './product-picture.css'

const { product } = defineProps<{ product: Product }>()
</script>

<template>
  <span class="picture" :class="[`picture--${product.kind}`, product.frame && `picture--${product.frame}`]">
    <img
      v-for="work in product.works"
      :key="work.slug"
      :src="artImage(work.slug)"
      :style="{ '--ratio': work.width / work.height }"
      alt=""
    >
  </span>
</template>
