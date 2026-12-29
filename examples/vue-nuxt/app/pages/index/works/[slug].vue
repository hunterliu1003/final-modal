<script setup lang="ts">
import { artImage, artwork } from '~/art'
import { neighbors, order } from '~/artwork-page/demo'
import '~/artwork-page/work.css'

definePageMeta({
  /** One page for all works: with one for each, Previous and Next would lose the focus. */
  key: 'work',
  validate: ({ params }) => order.includes(String(params.slug)),
})

const route = useRoute()
const { app: { baseURL }, public: { siteUrl } } = useRuntimeConfig()

const work = computed(() => artwork(String(route.params.slug)))
const previous = computed(() => artwork(neighbors(work.value.slug).previous))
const next = computed(() => artwork(neighbors(work.value.slug).next))

const article = useTemplateRef('article')
const direction = ref<'previous' | 'next'>()
const copied = ref('')

watch(work, ({ slug }, last) => {
  direction.value = neighbors(last.slug).next === slug ? 'next' : 'previous'
  copied.value = ''
  article.value?.parentElement?.scrollTo(0, 0)
})

async function copyLink() {
  copied.value = ''
  try {
    await navigator.clipboard.writeText(location.href)
    copied.value = 'Copied'
  }
  catch {
    copied.value = 'Could not copy'
  }
}

useSeoMeta({
  title: () => `${work.value.title}, ${work.value.artist}`,
  ogTitle: () => work.value.title,
  description: () => work.value.note,
  ogImage: () => ({
    url: new URL(baseURL + artImage(work.value.slug, 1400), siteUrl).href,
    width: work.value.width,
    height: work.value.height,
    alt: work.value.title,
  }),
})
</script>

<template>
  <article ref="article" tabindex="-1" class="work" :data-direction="direction" :style="{ '--color': work.color, '--ratio': `${work.width} / ${work.height}` }">
    <p class="work__room">
      <i class="icon icon--map-pin" />{{ work.room }}
    </p>
    <div :key="work.slug" class="work__view">
      <div class="work__wall">
        <img
          class="work__picture"
          :src="baseURL + artImage(work.slug, 1400)"
          :style="{ backgroundImage: `url(${baseURL + artImage(work.slug)})` }"
          :width="work.width"
          :height="work.height"
          :alt="work.title"
          fetchpriority="high"
        >
      </div>
      <div class="work__label">
        <h2 id="work-title" class="work-title">
          {{ work.title }}
        </h2>
        <p class="work__artist">
          {{ work.artist }}<br>
          <span class="muted">{{ work.date }}</span>
        </p>
        <p class="work__note">
          {{ work.note }}
        </p>
        <dl class="work__facts">
          <dt class="muted">
            Medium
          </dt>
          <dd>{{ work.medium }}</dd>
          <dt class="muted">
            Size
          </dt>
          <dd>{{ work.size }}</dd>
        </dl>
      </div>
    </div>
    <nav class="work__bar" aria-label="Works">
      <NuxtLink :to="`/works/${previous.slug}`" replace rel="prev" class="icon-button" :aria-label="`Previous: ${previous.title}`" aria-keyshortcuts="ArrowLeft">
        <i class="icon icon--arrow-left" />
      </NuxtLink>
      <p class="work__place muted" role="status">
        <span class="visually-hidden">{{ work.title }}, </span>{{ order.indexOf(work.slug) + 1 }} of {{ order.length }}
      </p>
      <NuxtLink :to="`/works/${next.slug}`" replace rel="next" class="icon-button" :aria-label="`Next: ${next.title}`" aria-keyshortcuts="ArrowRight">
        <i class="icon icon--arrow-right" />
      </NuxtLink>
      <button type="button" class="button" @click="copyLink">
        <i class="icon" :class="copied === 'Copied' ? 'icon--check' : 'icon--link'" />
        {{ copied || 'Copy link' }}
      </button>
      <span class="visually-hidden" role="status">{{ copied }}</span>
    </nav>
  </article>
</template>
