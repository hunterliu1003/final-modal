<script setup lang="ts">
import { page } from '../../shared/texts'

defineEmits<{ open: [] }>()
</script>

<template>
  <main class="page">
    <h1 class="page__title">
      {{ page.title }}
    </h1>
    <p class="muted">
      {{ page.text }}
    </p>
    <div class="page__bar">
      <button type="button" class="button button--primary" @click="$emit('open')">
        Open
      </button>
      <p role="status">
        <slot />
      </p>
    </div>
    <label v-for="row in page.rows" :key="row" class="page__row">
      <input type="checkbox">
      {{ row }}
    </label>
  </main>
</template>
