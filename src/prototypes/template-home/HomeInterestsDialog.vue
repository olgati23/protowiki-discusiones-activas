<script setup lang="ts">
/** Article-based interest picker used on Wikipedia Home and Suggested edits. */
import { computed, ref, watch } from 'vue'
import type { ChipInputItem, MenuItemData } from '@wikimedia/codex'
import { CdxCard, CdxDialog, CdxField, CdxMultiselectLookup, CdxProgressIndicator } from '@wikimedia/codex'

import { wikimediaApiFetchHeaders } from '@/config'

import type { HomeArticleCard } from './HomeArticleCards.vue'
import { loadDailyReads } from './loadDailyReads'

const props = defineProps<{
  title?: string
  open: boolean
  selectedInterests: string[]
}>()

const emit = defineEmits<{
  'update:open': [value: boolean]
  'update:selected-interests': [value: string[]]
}>()

const draftInterests = ref<string[]>([])
const draftChips = ref<ChipInputItem[]>([])
const lookupValue = ref('')
const lookupResults = ref<MenuItemData[]>([])
const recommendations = ref<HomeArticleCard[]>([])
const recommendationLoading = ref(false)
const recommendationError = ref(false)
const selectedKey = (values: Array<string | number>) => values.map(String).join('\n')

const sectionTitle = computed(() => (draftInterests.value.length ? 'Related articles' : 'Random articles'))
const maxInterestsReached = computed(() => draftInterests.value.length >= 10)

let lookupController: AbortController | null = null
let recommendationController: AbortController | null = null
let lookupTimer: ReturnType<typeof setTimeout> | undefined

watch(
  () => props.open,
  (open) => {
    if (open) {
      draftInterests.value = [...props.selectedInterests]
      draftChips.value = draftInterests.value.map((value) => ({ value }))
      lookupValue.value = ''
      lookupResults.value = []
      void updateRecommendations()
    } else {
      lookupController?.abort()
      recommendationController?.abort()
    }
  },
)

watch(
  draftInterests,
  (values) => {
    if (selectedKey(values) !== selectedKey(draftChips.value.map((chip) => chip.value))) {
      draftChips.value = values.map((value) => ({ value }))
    }
    if (props.open) void updateRecommendations()
    lookupResults.value = lookupResults.value.map((item) => ({
      ...item,
      disabled: values.length >= 10,
    }))
  },
  { deep: true },
)

watch(draftChips, (chips) => {
  const values = chips.map((chip) => String(chip.value))
  if (selectedKey(values) !== selectedKey(draftInterests.value)) draftInterests.value = values
})

async function searchArticles(query: string): Promise<void> {
  lookupController?.abort()
  const trimmed = query.trim()
  if (!trimmed) {
    lookupResults.value = []
    return
  }

  const controller = new AbortController()
  lookupController = controller
  const params = new URLSearchParams({
    action: 'query',
    generator: 'search',
    gsrsearch: trimmed,
    gsrnamespace: '0',
    gsrlimit: '8',
    prop: 'pageimages|description',
    piprop: 'thumbnail',
    pithumbsize: '96',
    format: 'json',
    formatversion: '2',
    origin: '*',
  })

  try {
    const response = await fetch(`https://en.wikipedia.org/w/api.php?${params}`, {
      signal: controller.signal,
      headers: wikimediaApiFetchHeaders('home-interests-lookup'),
    })
    if (!response.ok) throw new Error(`Wikipedia search failed (HTTP ${response.status}).`)
    const data = (await response.json()) as {
      query?: { pages?: Array<{ title: string; description?: string; thumbnail?: { source?: string } }> }
    }
    if (controller.signal.aborted) return
    const selected = new Set(draftInterests.value)
    lookupResults.value = (data.query?.pages ?? [])
      .filter((page) => !selected.has(page.title))
      .map((page) => ({
        value: page.title,
        label: page.title,
        description: page.description,
        thumbnail: page.thumbnail?.source ? { url: page.thumbnail.source } : null,
        disabled: maxInterestsReached.value,
      }))
  } catch (error) {
    if (!controller.signal.aborted) lookupResults.value = []
    if (!controller.signal.aborted) console.warn('Could not search Wikipedia interests.', error)
  }
}

function onLookupInput(value: string | number): void {
  lookupValue.value = String(value)
  if (lookupTimer) clearTimeout(lookupTimer)
  lookupTimer = setTimeout(() => void searchArticles(String(value)), 200)
}

async function updateRecommendations(): Promise<void> {
  recommendationController?.abort()
  const controller = new AbortController()
  recommendationController = controller
  recommendationLoading.value = true
  recommendationError.value = false

  try {
    recommendations.value = await loadDailyReads(draftInterests.value, controller.signal)
  } catch (error) {
    if (controller.signal.aborted) return
    recommendations.value = []
    recommendationError.value = true
    console.warn('Could not load interest recommendations.', error)
  } finally {
    if (!controller.signal.aborted) recommendationLoading.value = false
  }
}

function applyInterests(): void {
  emit('update:selected-interests', [...draftInterests.value])
  emit('update:open', false)
}

function cancel(): void {
  emit('update:open', false)
}
</script>

<template>
  <CdxDialog
    :open="props.open"
    class="home-interests-dialog"
    :title="props.title ?? 'Select interests'"
    use-close-button
    close-button-label="Close"
    stacked-actions
    :primary-action="{ label: 'Done', actionType: 'progressive' }"
    :default-action="{ label: 'Cancel' }"
    @update:open="emit('update:open', $event)"
    @primary="applyInterests"
    @default="cancel"
  >
    <div class="home-interests-dialog__content">
      <CdxField class="home-interests-dialog__field">
        <template #label>What are you interested in?</template>
        <CdxMultiselectLookup
          v-model:selected="draftInterests"
          v-model:input-chips="draftChips"
          v-model:input-value="lookupValue"
          :menu-items="lookupResults"
          :highlight-query="true"
          placeholder="Search articles and topics"
          @input="onLookupInput"
        />
        <template #description>
          <span v-if="maxInterestsReached">You can select up to 10 interests.</span>
        </template>
      </CdxField>

      <section class="home-interests-dialog__recommendations" aria-live="polite">
        <h3>{{ sectionTitle }}</h3>
        <div v-if="recommendationLoading" class="home-interests-dialog__loading">
          <CdxProgressIndicator inline />
          <span>Finding articles…</span>
        </div>
        <p v-else-if="recommendationError" class="home-interests-dialog__message">
          Couldn't load articles right now.
        </p>
        <div v-else-if="recommendations.length" class="home-interests-dialog__cards">
          <CdxCard
            v-for="article in recommendations"
            :key="article.title"
            class="home-interests-dialog__card"
            :thumbnail="article.thumbnailUrl ? { url: article.thumbnailUrl } : null"
            thumbnail-size="small"
            force-thumbnail
          >
            <template #title>{{ article.title }}</template>
          </CdxCard>
        </div>
        <p v-else class="home-interests-dialog__message">No related articles found.</p>
      </section>
    </div>
  </CdxDialog>
</template>

<style scoped>
.home-interests-dialog__content {
  display: flex;
  flex-direction: column;
  gap: var(--spacing-150);
}

.home-interests-dialog__field {
  margin: 0;
}

.home-interests-dialog__recommendations h3 {
  margin: 0 0 var(--spacing-75);
  font-size: var(--font-size-medium);
  line-height: var(--line-height-medium);
  font-weight: var(--font-weight-bold);
}

.home-interests-dialog__cards {
  display: grid;
  gap: var(--spacing-75);
}

.home-interests-dialog__card {
  width: 100%;
}

.home-interests-dialog__loading {
  display: flex;
  align-items: center;
  gap: var(--spacing-50);
  color: var(--color-subtle);
}

.home-interests-dialog__message {
  margin: 0;
  color: var(--color-subtle);
}

.home-interests-dialog :deep(.cdx-dialog__body) {
  padding-block: var(--spacing-100);
}
</style>

<style>
.cdx-dialog-backdrop:has(.home-interests-dialog) {
  background-color: var(--background-color-base);
}
</style>
