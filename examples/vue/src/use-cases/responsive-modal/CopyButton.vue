<script setup lang="ts">
import { onBeforeUnmount, ref } from 'vue'
import { copyText } from './copy'

defineOptions({ inheritAttrs: false })

const { text, label } = defineProps<{
  text: string
  label: string
}>()

const copied = ref(false)
let timer: ReturnType<typeof setTimeout>

async function copy() {
  copied.value = await copyText(text)
  clearTimeout(timer)
  timer = setTimeout(() => copied.value = false, 2000)
}

onBeforeUnmount(() => clearTimeout(timer))
</script>

<template>
  <button type="button" class="button copy" :data-copied="copied || undefined" v-bind="$attrs" @click="copy">
    <span><i class="icon icon--copy" />{{ label }}</span>
    <span><i class="icon icon--check" />Copied</span>
  </button>
  <span class="visually-hidden" role="status">{{ copied ? 'Copied' : '' }}</span>
</template>
