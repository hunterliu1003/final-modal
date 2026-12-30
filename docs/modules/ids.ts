import { defineNuxtModule } from '@nuxt/kit'

/**
 * Nuxt takes `onServerPrefetch()` out of what the browser gets, but Vue counts by it: every `useId()` after an icon would be another one than that of the
 * server, and `aria-controls` would name an element that is not there.
 */
export default defineNuxtModule({
  setup(_options, nuxt) {
    const { client } = nuxt.options.optimization.treeShake.composables
    client.vue = client.vue!.filter(name => name !== 'onServerPrefetch')
  },
})
