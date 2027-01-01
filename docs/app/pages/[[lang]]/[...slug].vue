<script setup lang="ts">
/** The page of Docus with one change: the pages come from several folders of content, and the edit link has to know from which. */
import type { ContentNavigationItem } from '@nuxt/content'
import { findPageHeadline } from '@nuxt/content/utils'
import { kebabCase } from 'scule'

definePageMeta({ layout: 'docs' })

const route = useRoute()
const { github } = useAppConfig()
const navigation = inject<Ref<ContentNavigationItem[]>>('navigation')!

const [{ data: page }, { data: surround }] = await Promise.all([
  useAsyncData(kebabCase(route.path), () => queryCollection('docs').path(route.path).first()),
  useAsyncData(`${kebabCase(route.path)}-surround`, () => queryCollectionItemSurroundings('docs', route.path, { fields: ['description'] })),
])
if (!page.value)
  throw createError({ statusCode: 404, statusMessage: 'Page not found', fatal: true })

const title = page.value.seo?.title || page.value.title
const description = page.value.seo?.description || page.value.description
const headline = computed(() => findPageHeadline(navigation.value, page.value!.path))
const breadcrumbs = computed(() => findPageBreadcrumbs(navigation.value, page.value!.path))

useSeo({ title, description, type: 'article', breadcrumbs })
defineOgImage('Docs', { headline: headline.value, title: title.slice(0, 60), description: formatOgDescription(title, description) })
addPrerenderPath(`/raw${route.path}.md`)
</script>

<template>
  <UPage v-if="page">
    <UPageHeader
      :title="page.title"
      :description="page.description"
      :headline="headline"
      :ui="{ wrapper: 'flex-row items-center flex-wrap justify-between' }"
    >
      <template #links>
        <UButton v-for="link in page.links" :key="link.to" size="sm" v-bind="link" />
        <DocsPageHeaderLinks />
      </template>
    </UPageHeader>

    <UPageBody>
      <ContentRenderer :value="page" />
      <div class="flex items-center gap-2 text-sm text-muted before:h-px before:flex-1 before:bg-border after:h-px after:flex-1 after:bg-border">
        <UButton variant="link" color="neutral" icon="i-lucide-pen" :to="`${github.url}/edit/${github.branch}/${github.rootDir}/content/${page.source}`" target="_blank">
          Edit this page
        </UButton>
        or
        <UButton variant="link" color="neutral" icon="i-lucide-alert-circle" :to="`${github.url}/issues/new/choose`" target="_blank">
          Report an issue
        </UButton>
      </div>
      <UContentSurround :surround="surround" />
    </UPageBody>

    <template v-if="page.body?.toc?.links?.length" #right>
      <DocsAsideRight :page="page" />
    </template>
  </UPage>
</template>
