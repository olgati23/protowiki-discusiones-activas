<script setup lang="ts">
import { computed, onMounted, ref, watch } from 'vue'
import ArticleReviewChip from '@/components/article/ArticleReviewChip.vue'
import ArticleLive from '@/components/article/ArticleLive.vue'
import ChromeWrapper from '@/components/chrome/ChromeWrapper.vue'
import { useWikiPageTitleQuery } from '@/composables/useWikiPageTitleQuery'
import {
  ARTICLE_TEMPLATE_PATH,
  SAVED_PAGES_TEMPLATE_PATH,
  VISUAL_EDITOR_TEMPLATE_PATH,
} from '@/composables/webTemplatePaths'

definePage({
  meta: {
    category: 'prototype',
    platform: 'web',
    spotlight: true,
  },
})

interface BacklogPage {
  pageid: number
  title: string
}

const { titleFromQuery, setWikiPageTitle } = useWikiPageTitleQuery()
const pages = ref<BacklogPage[]>([])
const selectedTitle = ref('')
const loading = ref(true)
const error = ref('')
const article = computed(() => selectedTitle.value || undefined)

function selectArticle(title: string) {
  selectedTitle.value = title
  setWikiPageTitle(title)
}

watch(titleFromQuery, (title) => {
  if (title && pages.value.some((page) => page.title === title)) {
    selectedTitle.value = title
  }
})

onMounted(async () => {
  const url = new URL('https://en.wikipedia.org/w/api.php')
  url.search = new URLSearchParams({
    action: 'pagetriagelist',
    format: 'json',
    formatversion: '2',
    origin: '*',
    namespace: '0',
    showunreviewed: '1',
    showothers: '1',
    limit: '200',
    dir: 'newestfirst',
  }).toString()

  try {
    const response = await fetch(url, { headers: { Accept: 'application/json' } })
    if (!response.ok) throw new Error(`Wikipedia returned HTTP ${response.status}`)
    const data = await response.json() as { pagetriagelist?: { pages?: BacklogPage[] } }
    pages.value = data.pagetriagelist?.pages ?? []
    if (!pages.value.length) throw new Error('The New Pages Patrol backlog returned no articles.')

    const requested = titleFromQuery.value
    const match = requested && pages.value.find((page) => page.title === requested)
    selectArticle(match?.title ?? pages.value[0].title)
  } catch (cause) {
    error.value = cause instanceof Error ? cause.message : 'Could not load Wikipedia’s New Pages Patrol backlog.'
  } finally {
    loading.value = false
  }
})
</script>

<template>
  <ChromeWrapper :saved-pages-route="SAVED_PAGES_TEMPLATE_PATH">
    <section class="backlog-picker" aria-labelledby="backlog-heading">
      <div class="backlog-picker__copy">
        <h2 id="backlog-heading">English Wikipedia · New Pages Patrol</h2>
        <p>Choose an unreviewed article from the live backlog.</p>
      </div>

      <label class="backlog-picker__label" for="backlog-article">Article</label>
      <select
        id="backlog-article"
        class="backlog-picker__select"
        :value="selectedTitle"
        :disabled="loading || !!error"
        @change="selectArticle(($event.target as HTMLSelectElement).value)"
      >
        <option v-for="page in pages" :key="page.pageid" :value="page.title">
          {{ page.title }}
        </option>
      </select>

      <div v-if="selectedTitle" class="backlog-picker__status">
        <ArticleReviewChip :article-title="selectedTitle" />
      </div>
      <p v-if="loading" class="backlog-picker__message" role="status">Loading the current backlog…</p>
      <p v-else-if="error" class="backlog-picker__message backlog-picker__message--error" role="alert">
        {{ error }}
      </p>
    </section>

    <ArticleLive
      v-if="article"
      :edit-route="VISUAL_EDITOR_TEMPLATE_PATH"
      :wiki-link-route="ARTICLE_TEMPLATE_PATH"
      :saved-pages-route="SAVED_PAGES_TEMPLATE_PATH"
      :article="article"
      unreviewed
      @title-resolved="(title) => { if (title !== selectedTitle) selectArticle(title) }"
    />
  </ChromeWrapper>
</template>

<style scoped>
.backlog-picker {
  display: grid;
  grid-template-columns: minmax(0, 1fr) auto;
  align-items: end;
  gap: 8px 16px;
  max-width: 952px;
  margin: 16px auto 0;
  padding: 16px;
  border: 1px solid var(--border-color-subtle, #a2a9b1);
  border-radius: var(--border-radius-base, 2px);
  background: var(--background-color-base, #fff);
}

.backlog-picker__copy {
  grid-column: 1 / -1;
}

.backlog-picker__copy h2 {
  margin: 0 0 4px;
  font-size: 1rem;
}

.backlog-picker__copy p,
.backlog-picker__message {
  margin: 0;
  color: var(--color-subtle, #54595d);
  font-size: 0.875rem;
}

.backlog-picker__label {
  font-weight: var(--font-weight-semibold, 600);
}

.backlog-picker__select {
  width: 100%;
  min-width: 0;
  grid-column: 1 / -1;
  padding: 8px;
  color: var(--color-base, #202122);
  background: var(--background-color-base, #fff);
  border: 1px solid var(--border-color-base, #72777d);
  border-radius: var(--border-radius-base, 2px);
  font: inherit;
}

.backlog-picker__status {
  grid-column: 1 / -1;
}

.backlog-picker__message {
  grid-column: 1 / -1;
}

.backlog-picker__message--error {
  color: var(--color-error, #b32424);
}
</style>
