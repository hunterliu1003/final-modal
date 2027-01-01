<script setup lang="ts">
import type { Component } from 'vue'
import { onMounted, onUnmounted, ref } from 'vue'

const { modal, name, next, defaultOpen, inPlace } = defineProps<{
  modal: Component
  name: string
  /** The modal of another island that a button in this one opens. */
  next?: string
  defaultOpen?: boolean
  inPlace?: boolean
}>()

const open = ref(defaultOpen)
const show = () => open.value = true
const openNext = () => window.dispatchEvent(new Event(`open ${next}`))

onMounted(() => window.addEventListener(`open ${name}`, show))
onUnmounted(() => window.removeEventListener(`open ${name}`, show))
</script>

<template>
  <button type="button" @click="show">
    Open {{ name }}
  </button>
  <component
    :is="modal"
    v-model="open"
    :teleport-to="inPlace ? false : 'body'"
    class="center"
    content-class="card"
    content-transition="vfm-fade"
    overlay-transition="vfm-fade"
    :aria-label="name"
  >
    <input aria-label="Name">
    <button v-if="next" type="button" @click="openNext">
      Open {{ next }}
    </button>
    <slot />
  </component>
</template>
