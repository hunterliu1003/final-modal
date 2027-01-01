<script setup lang="ts">
/** The one of Docus without its MCP server, which a static site does not have. */
import { useClipboard } from '@vueuse/core'

const route = useRoute()
const { copy, copied } = useClipboard()

const markdown = computed(() => `/raw${route.path}.md`)
const address = () => new URL(markdown.value, location.origin).href
const question = () => encodeURIComponent(`Read ${address()} so I can ask questions about it.`)

const items = [
  { label: 'Copy link to the Markdown', icon: 'i-lucide-link', onSelect: () => copy(address()) },
  { label: 'View as Markdown', icon: 'i-simple-icons-markdown', onSelect: () => open(address()) },
  { label: 'Open in ChatGPT', icon: 'i-simple-icons-openai', onSelect: () => open(`https://chatgpt.com/?hints=search&q=${question()}`) },
  { label: 'Open in Claude', icon: 'i-simple-icons-anthropic', onSelect: () => open(`https://claude.ai/new?q=${question()}`) },
]

async function copyPage() {
  copy(await $fetch<string>(markdown.value, { responseType: 'text' }))
}
</script>

<template>
  <UFieldGroup size="sm">
    <UButton
      label="Copy page"
      :icon="copied ? 'i-lucide-check' : 'i-lucide-copy'"
      color="neutral"
      variant="soft"
      :ui="{ leadingIcon: 'size-3.5' }"
      @click="copyPage"
    />
    <UDropdownMenu size="sm" :items="items" :content="{ align: 'end' }">
      <UButton
        icon="i-lucide-chevron-down"
        color="neutral"
        variant="soft"
        class="border-l border-muted"
        aria-label="More ways to read this page"
      />
    </UDropdownMenu>
  </UFieldGroup>
</template>
