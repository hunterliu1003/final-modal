<script setup lang="ts">
import { isNavigationFailure, NavigationFailureType } from 'vue-router'
import '~/artwork-page/work-modal.css'

const router = useRouter()
const { currentRoute } = router

/** Nuxt names the page after its file: `pages/index/works/[slug].vue`. */
const hasWork = () => currentRoute.value.name === 'index-works-slug'

/** It closes at once, however long the way to the list takes. A link that is pressed meanwhile opens it again, also one to the same work. */
const isOpen = ref(hasWork())
onUnmounted(router.afterEach((to, from, failure) => {
  /** Of two, the later one decides. */
  if (!isNavigationFailure(failure, NavigationFailureType.cancelled))
    isOpen.value = hasWork()
}))
const open = computed({
  get: () => isOpen.value,
  set(open) {
    isOpen.value = open
    showList()
  },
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
    /** The router also counts the steps of the page around a frame, `navigation` does not. Some browsers from before 2026 have no `navigation`. */
    (window.navigation ?? router).back()
  else
    router.replace('/')
}

/** The page works before its script does: the focus of a visitor who is in it already stays where it is. */
function initialFocus() {
  return document.activeElement?.closest('.work-modal') ? undefined : '.work'
}

/** The list keeps its place, unless the work is out of sight there: after paging, after Forward, or when the visit started with the modal. */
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
