<script setup lang="ts">
import type { List } from './demo'
import { nextTick, ref, useTemplateRef } from 'vue'
import { artImage } from '../../art'

const { work } = defineProps<{ work: string }>()

const lists = defineModel<List[]>({ required: true })
const oldCount = lists.value.length

const input = useTemplateRef('input')
const checkboxes = useTemplateRef<HTMLInputElement[]>('checkboxes')
const name = ref('')

async function add() {
  const newName = name.value.trim()
  name.value = ''
  if (!newName) {
    input.value!.focus()
    return
  }
  lists.value.push({ id: lists.value.length, name: newName, works: [work] })
  await nextTick()
  /** Tells a screen reader what happened, and puts the keyboard of a phone away. */
  checkboxes.value!.at(-1)!.focus()
}
</script>

<template>
  <div class="save">
    <label
      v-for="(list, index) in lists"
      :key="list.id"
      class="save__list"
      :class="{ 'save__list--new': index >= oldCount }"
    >
      <img :src="artImage(list.works[0] ?? work)" alt="">
      <span>
        {{ list.name }}
        <span class="muted">{{ list.works.length }} {{ list.works.length === 1 ? 'work' : 'works' }}</span>
      </span>
      <input ref="checkboxes" v-model="list.works" type="checkbox" class="checkbox icon--check" :value="work">
    </label>
    <form class="save__new" @submit.prevent="add">
      <input ref="input" v-model="name" aria-label="New list" placeholder="New list" autocomplete="off" enterkeyhint="done">
      <button type="submit" class="button">
        Add
      </button>
    </form>
  </div>
</template>
