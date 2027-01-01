import { ref } from 'vue'

/** The slugs of the works to see. */
export const visit = ref<string[]>([])

export function toggleInVisit(slug: string) {
  visit.value = visit.value.includes(slug)
    ? visit.value.filter(other => other !== slug)
    : [...visit.value, slug]
}
