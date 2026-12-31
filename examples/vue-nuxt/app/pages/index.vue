<script setup lang="ts">
import type { Artwork } from '~/art'
import { artImage, artwork } from '~/art'
import { order, walk } from '~/artwork-page/demo'
import '~/artwork-page/demo.css'

definePageMeta({
  /** The list keeps its place while the modal opens and closes over it. */
  scrollToTop: (to, from) => to.matched[0] !== from.matched[0],
})

useSeoMeta({
  title: 'The collection',
  description: 'Paintings, prints, a tapestry and one small blue hippopotamus.',
})

const { baseURL } = useRuntimeConfig().app
const wings = walk.map(({ works, ...wing }) => ({ ...wing, works: works.map(artwork) }))

/** The files have 640 and 1400 pixels at their longer side. */
function sources({ slug, width, height }: Artwork) {
  const small = Math.round(640 * width / Math.max(width, height))
  return `${baseURL}${artImage(slug)} ${small}w, ${baseURL}${artImage(slug, 1400)} ${width}w`
}
</script>

<template>
  <div class="collection">
    <header class="collection__name">
      Atrium
    </header>
    <main>
      <div class="collection__title">
        <h1>The collection</h1>
        <p>Paintings, prints, a tapestry and one small blue hippopotamus. Open a work to stand in front of it, or send its link to someone who should.</p>
      </div>
      <section v-for="{ wing, text, works } in wings" :key="wing" class="wing">
        <header>
          <h2>{{ wing }}</h2>
          <p class="muted">
            {{ text }}
          </p>
        </header>
        <ul class="wing__works">
          <li v-for="work in works" :id="work.slug" :key="work.slug">
            <NuxtLink :to="`/works/${work.slug}`" class="hanging">
              <img
                :srcset="sources(work)"
                sizes="auto, (min-width: 48rem) 60vw, 90vw"
                :src="baseURL + artImage(work.slug)"
                :width="work.width"
                :height="work.height"
                :style="{ background: work.color }"
                :loading="work.slug === order[0] ? 'eager' : 'lazy'"
                alt=""
              >
              <span class="work-title">{{ work.title }}</span>
              <span class="muted">{{ work.artist }}, {{ work.date }}</span>
            </NuxtLink>
          </li>
        </ul>
      </section>
    </main>
    <footer class="collection__credit muted">
      Atrium is made up, its works are not. They belong to The Metropolitan Museum of Art, which shares these pictures under CC0.
    </footer>
    <WorkModal />
  </div>
</template>
