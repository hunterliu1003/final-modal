export default defineNuxtConfig({
  modules: ['@nuxtjs/tailwindcss', '@vue-final-modal/nuxt'],
  vite: {
    optimizeDeps: {
      /** Found one by one, they are bundled again after the page has loaded, and the plugin and the page end up with two copies of vue-final-modal. */
      include: ['vue-final-modal', '@iconify/vue'],
    },
  },
})
