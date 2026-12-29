<script setup lang="ts">
import { computed, ref } from 'vue'
import { artImage } from '../../art'
import { about, facts, lists as firstLists, link, work } from './demo'
import ResponsiveModal from './ResponsiveModal.vue'
import SaveWork from './SaveWork.vue'
import ShareWork from './ShareWork.vue'
import WorkStory from './WorkStory.vue'
import './demo.css'

const sharing = ref(false)
const saving = ref(false)
const reading = ref(false)

const lists = ref(firstLists)
const saved = computed(() => lists.value.some(({ works }) => works.includes(work.slug)))

const shared = { title: work.title, url: link }
const canShare = navigator.canShare?.(shared)

function share() {
  /** Closing the sheet of the system without sharing rejects. */
  navigator.share(shared).catch(() => {})
}
</script>

<template>
  <div class="artwork">
    <header class="artwork__bar">
      <span class="artwork__name">Atrium</span>
    </header>
    <main>
      <img
        class="artwork__image"
        :src="artImage(work.slug, 1400)"
        alt="A white unicorn lies in a round fence, chained to a tree, in a field of flowers"
        :style="{ background: work.color }"
      >
      <div class="artwork__text">
        <h1 class="work-title">
          {{ work.title }}
        </h1>
        <p class="artwork__artist">
          {{ work.artist }}, {{ work.date }}
        </p>
        <div class="artwork__actions">
          <button type="button" class="button" @click="sharing = true">
            <i class="icon icon--share-2" />Share
          </button>
          <button type="button" class="button" @click="saving = true">
            <i class="icon" :class="saved ? 'icon--bookmark-check' : 'icon--bookmark'" />{{ saved ? 'Saved' : 'Save' }}
          </button>
          <button type="button" class="button" @click="reading = true">
            <i class="icon icon--book-open" />The story
          </button>
        </div>
        <p v-for="paragraph in about" :key="paragraph">
          {{ paragraph }}
        </p>
        <dl class="artwork__facts">
          <div v-for="(value, name) in facts" :key="name">
            <dt>{{ name }}</dt>
            <dd>{{ value }}</dd>
          </div>
        </dl>
      </div>
    </main>
  </div>

  <ResponsiveModal v-model="sharing" title="Share">
    <ShareWork />
    <template v-if="canShare" #footer>
      <button type="button" class="button" @click="share">
        <i class="icon icon--share-2" />More ways to share
      </button>
    </template>
  </ResponsiveModal>

  <ResponsiveModal v-model="saving" title="Save to a list" description="Find it again on your visit.">
    <SaveWork v-model="lists" :work="work.slug" />
    <template #footer>
      <button type="button" class="button button--primary" @click="saving = false">
        Done
      </button>
    </template>
  </ResponsiveModal>

  <ResponsiveModal v-model="reading" title="The hunt for the unicorn" description="Seven tapestries, woven around 1500">
    <WorkStory />
  </ResponsiveModal>
</template>
