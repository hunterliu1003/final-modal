<script setup lang="ts">
const { app, name, entry, height = 480, title, bordered } = defineProps<{
  app: string
  /** Which one of the app. Without it, the app is the example. */
  name?: string
  /** The file that StackBlitz opens. */
  entry: string
  height?: number | string
  title?: string
  bordered?: boolean
}>()

const frame = useTemplateRef<HTMLIFrameElement>('frame')
const colorMode = useColorMode()
const ready = ref(false)
const narrow = ref(false)

const path = name ? `/?example=${name}` : '/'
const src = `/examples/${app}${path}`
const stackblitz = `https://stackblitz.com/github/hunterliu1003/final-modal/tree/master/examples/${app}?file=${encodeURIComponent(entry)}&initialPath=${encodeURIComponent(path)}`

function syncTheme() {
  frame.value!.contentDocument!.documentElement.dataset.theme = colorMode.value
}

function onLoad() {
  syncTheme()
  ready.value = true
}

onMounted(() => {
  if (frame.value!.contentDocument?.readyState === 'complete' && frame.value!.contentWindow!.location.href !== 'about:blank')
    onLoad()
})
watch(() => colorMode.value, syncTheme)
</script>

<template>
  <figure class="not-prose w-full" :class="{ 'my-5 overflow-hidden rounded-xl border border-default': bordered }">
    <div class="flex bg-elevated/50">
      <iframe
        ref="frame"
        :src="src"
        :title="title ?? `The example ${(name ?? app).replaceAll('-', ' ')}, running`"
        :height="height"
        loading="lazy"
        class="mx-auto w-full transition-[max-width,opacity] duration-300 motion-reduce:transition-none"
        :class="[narrow ? 'max-w-[390px] border-x border-default' : 'max-w-full', ready ? 'opacity-100' : 'opacity-0']"
        @load="onLoad"
      />
    </div>
    <figcaption class="flex items-center justify-end gap-1 border-t border-default p-1.5">
      <UButton
        color="neutral"
        variant="ghost"
        size="sm"
        class="max-md:hidden"
        :icon="narrow ? 'i-lucide-monitor' : 'i-lucide-smartphone'"
        :label="narrow ? 'As on a desktop' : 'As on a phone'"
        @click="narrow = !narrow"
      />
      <UButton color="neutral" variant="ghost" size="sm" icon="i-lucide-maximize-2" label="Full page" :to="src" target="_blank" external />
      <UButton color="neutral" variant="ghost" size="sm" icon="i-simple-icons-stackblitz" label="StackBlitz" :to="stackblitz" target="_blank" />
    </figcaption>
  </figure>
</template>
