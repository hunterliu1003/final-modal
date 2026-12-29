<script setup lang="ts">
import type { Fixture } from '../../../shared/fixture'
import { ModalsContainer } from '@final-modal/vue'
import { provide, ref, shallowRef } from 'vue'
import { fixtureKey } from './fixture'
import Modals from './Modals.vue'
import NamedModal from './NamedModal.vue'

const { fixture } = defineProps<{ fixture: Fixture }>()
const state = shallowRef(fixture.get())
fixture.subscribe(() => state.value = fixture.get())
provide(fixtureKey, { fixture, state })

const { place, inside, hideable } = fixture.config
const clicks = ref(0)
</script>

<template>
  <main>
    <button id="page-button" :data-clicks="clicks" @click="clicks++">
      Page
    </button>
    <input id="page-input">
    <button id="open-a" @click="fixture.setShow('a', true)">
      Open a
    </button>
    <button id="open-d" @click="fixture.setShow('d', true)">
      Open d
    </button>
    <button id="open-h" @click="fixture.openHandle('h')">
      Open h
    </button>
    <div v-for="name in (['scroller', 'relative'] as const)" :id="name" :key="name">
      <template v-if="place === name">
        <NamedModal name="a" />
        <NamedModal v-if="!inside" name="b" />
      </template>
      <div class="filler" />
    </div>
    <KeepAlive v-if="hideable">
      <Modals v-if="!state.hidden" />
    </KeepAlive>
    <Modals v-else-if="state.mounted.page" />
    <div class="tall" />
  </main>
  <ModalsContainer v-if="state.containers[0]" />
  <ModalsContainer v-if="state.containers[1]" />
</template>
