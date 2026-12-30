<script setup lang="ts">
const router = useRouter()
const { siteUrl } = useRuntimeConfig().public

/** Without the query, which campaigns add, and without the slash at the end, which some hosts add. */
const canonical = () => (siteUrl + router.resolve(router.currentRoute.value.path).href).replace(/\/$/, '')

useHead({ link: [{ rel: 'canonical', href: canonical }] })
useSeoMeta({ ogUrl: canonical, ogSiteName: 'Atrium', twitterCard: 'summary_large_image' })
</script>

<template>
  <NuxtPage />
</template>
