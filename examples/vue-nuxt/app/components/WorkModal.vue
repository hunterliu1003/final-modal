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

/** How long the history was when the work was opened. */
let entries = 0
watchPostEffect(() => entries = open.value ? history.length : 0)

/**
 * Goes back when the modal was opened from the list, so that Forward opens it again. Otherwise the list takes the place of the work,
 * also when more has happened since: a frame shares its history with the page around it, and Back would undo what was done there.
 */
function showList() {
  const { back } = router.options.history.state
  if (back && router.resolve(String(back)).path === '/' && history.length === entries)
    router.back()
  else
    router.replace('/')
}

/** Should Back have led elsewhere after all: while the route stays open, no other work could open the modal again. */
function onClosed() {
  if (open.value)
    router.replace('/')
}

/** The page works before its script does: the focus of a visitor who is in it already stays where it is. */
function initialFocus() {
  return document.activeElement?.closest('.work-modal') ? undefined : '.work'
}

/** The list keeps its place, unless the work is out of sight there: after paging, or when the visit started with the modal. */
function setReturnFocus(previous: HTMLElement | SVGElement) {
  const link = document.getElementById(String(shown.value.params.slug))?.querySelector('a')
  if (!link)
    return previous
  const { top, bottom } = link.getBoundingClientRect()
  if (bottom < 0 || top > innerHeight)
    window.scrollBy(0, (top + bottom - innerHeight) / 2)
  return link
}

function follow(rel: 'prev' | 'next') {
  document.querySelector<HTMLElement>(`.work-modal a[rel=${rel}]`)?.click()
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
    :focus-trap="{ initialFocus, preventScroll: true, setReturnFocus }"
    aria-labelledby="work-title"
    @closed="onClosed"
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
