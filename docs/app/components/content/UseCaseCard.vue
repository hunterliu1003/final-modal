<script setup lang="ts">
import { useElementVisibility, useMediaQuery } from '@vueuse/core'

const { name, title, description, to, heading = 'h3' } = defineProps<{
  name: string
  title: string
  description: string
  to: string
  heading?: 'h2' | 'h3'
}>()

const clip = useTemplateRef('clip')
const isVisible = useElementVisibility(clip, { rootMargin: '100px' })
const wantsLessMotion = useMediaQuery('(prefers-reduced-motion: reduce)')
const colorMode = useColorMode()
/** One switch for every clip: what moves by itself needs a way to stop it. */
const paused = useState('clips-paused', () => false)
const isPlaying = ref(false)
const plays = computed(() => isVisible.value && !wantsLessMotion.value && !paused.value)

watch(plays, (value) => {
  if (!value)
    isPlaying.value = false
})
</script>

<template>
  <article class="group relative">
    <div ref="clip" class="relative aspect-16/10 overflow-hidden rounded-2xl border border-default bg-elevated transition-colors group-hover:border-accented">
      <img
        v-for="theme in ['light', 'dark']"
        :key="theme"
        :src="`/clips/${name}-${theme}.webp`"
        alt=""
        loading="lazy"
        class="absolute inset-0 m-auto h-full"
        :class="theme === 'light' ? 'dark:hidden' : 'hidden dark:block'"
      >
      <video
        v-if="plays"
        :key="colorMode.value"
        :src="`/clips/${name}-${colorMode.value}.mp4`"
        class="absolute inset-0 m-auto h-full transition-opacity duration-300"
        :class="{ 'opacity-0': !isPlaying }"
        autoplay
        muted
        loop
        playsinline
        aria-hidden="true"
        @playing="isPlaying = true"
      />
    </div>
    <component :is="heading" class="mt-4 text-lg font-semibold text-highlighted">
      <NuxtLink :to="to" class="after:absolute after:inset-0 after:rounded-2xl focus-visible:outline-none focus-visible:after:ring-2 focus-visible:after:ring-primary">
        {{ title }}
      </NuxtLink>
    </component>
    <p class="mt-1 text-muted">
      {{ description }}
    </p>
    <UButton
      v-if="!wantsLessMotion"
      class="absolute right-3 top-3 opacity-0 transition-opacity focus-visible:opacity-100 group-hover:opacity-100 [@media(hover:none)]:opacity-100"
      color="neutral"
      variant="outline"
      size="sm"
      :icon="paused ? 'i-lucide-play' : 'i-lucide-pause'"
      :aria-label="paused ? 'Play the previews' : 'Pause the previews'"
      @click="paused = !paused"
    />
  </article>
</template>
