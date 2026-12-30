/** Each framework has a site of its own, and `hub` leads to them. All are built from this folder, see site.ts. */
export const SITES = {
  hub: { title: 'Final Modal', url: 'https://final-modal.org' },
  vue: { title: 'Final Modal for Vue', framework: 'Vue', icon: 'i-simple-icons-vuedotjs', url: 'https://vue.final-modal.org' },
  react: { title: 'Final Modal for React', framework: 'React', icon: 'i-simple-icons-react', url: 'https://react.final-modal.org' },
  svelte: { title: 'Final Modal for Svelte', framework: 'Svelte', icon: 'i-simple-icons-svelte', url: 'https://svelte.final-modal.org' },
  solid: { title: 'Final Modal for Solid', framework: 'Solid', icon: 'i-simple-icons-solid', url: 'https://solid.final-modal.org' },
  angular: { title: 'Final Modal for Angular', framework: 'Angular', icon: 'i-simple-icons-angular', url: 'https://angular.final-modal.org' },
  web: { title: 'Final Modal for the web', framework: 'Web Components', icon: 'i-simple-icons-webcomponentsdotorg', url: 'https://web.final-modal.org' },
} as const

export type Site = keyof typeof SITES
export type Platform = Exclude<Site, 'hub'>

/** What a framework has no use for in content/shared. Astro has no integration of its own for Angular. */
export const LEFT_OUT: Partial<Record<Site, string[]>> = {
  angular: ['2.get-started/1.guide/7.astro.md'],
}

/** Whose examples are still being written: a page says so where one is missing. */
export const IN_PROGRESS: Site[] = ['solid', 'angular']

/** The docs of vue-final-modal before 5, which stay where they are. */
export const OLDER_DOCS = [
  { label: 'vue-final-modal 4, for Vue 3', to: 'https://v4.vue-final-modal.org' },
  { label: 'vue-final-modal 3, for Vue 3', to: 'https://v3.vue-final-modal.org' },
  { label: 'vue-final-modal 2, for Vue 2', to: 'https://v2.vue-final-modal.org' },
]
