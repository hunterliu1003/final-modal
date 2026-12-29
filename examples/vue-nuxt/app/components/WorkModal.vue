<script setup lang="ts">
import '~/artwork-page/work-modal.css'

const router = useRouter()
const { currentRoute } = router

/** Nuxt names the page after its file: `pages/index/works/[slug].vue`. */
const open = computed({
  get: () => currentRoute.value.name === 'index-works-slug',
  set: showList,
})

/** The address of the work that was open last: at `/` the router has no page for the modal any more, but it still has to leave with one. */
const shown = computed<typeof currentRoute.value>(last => open.value || !last ? currentRoute.value : last)

/** After a swipe back, a phone shows the list before the router knows: the modal must not leave a second time. */
const transition = reactive({ name: 'work-modal', css: true })
const onPopstate = ({ hasUAVisualTransition }: PopStateEvent) => transition.css = !hasUAVisualTransition

onMounted(() => window.addEventListener('popstate', onPopstate))
onUnmounted(() => window.removeEventListener('popstate', onPopstate))
watch(currentRoute, () => transition.css = true, { flush: 'post' })

/** Goes back when the modal was opened from the list, so that Forward opens it again. Otherwise the list takes the place of the work. */
function showList() {
  const { back } = router.options.history.state
  if (back && router.resolve(String(back)).path === '/')
    router.back()
  else
    router.replace('/')
}

/** The list keeps its place, unless it does not show the work: after paging, or when the visit started with the modal. */
function setReturnFocus() {
  const link = document.querySelector<HTMLElement>(`#${shown.value.params.slug} a`)!
  const { top, bottom } = link.getBoundingClientRect()
  if (bottom < 0 || top > innerHeight)
    link.scrollIntoView({ block: 'center' })
  return link
}

function follow(rel: 'prev' | 'next') {
  document.querySelector<HTMLElement>(`a[rel=${rel}]`)?.click()
}
</script>

<template>
  <VueFinalModal
    v-slot="{ close }"
    v-model="open"
    class="work-modal"
    overlay-class="work-modal__overlay"
    content-class="work-modal__content"
    :content-transition="transition"
    :overlay-transition="transition"
    :focus-trap="{ initialFocus: '.work', preventScroll: true, setReturnFocus }"
    aria-labelledby="work-title"
    @keydown.left.exact="follow('prev')"
    @keydown.right.exact="follow('next')"
  >
    <a
      :href="router.resolve({ path: '/', hash: `#${shown.params.slug}` }).href"
      class="icon-button work-modal__close"
      aria-label="Close"
      @click.prevent="close()"
    >
      <i class="icon icon--x" />
    </a>
    <NuxtPage :route="shown" />
  </VueFinalModal>
</template>
