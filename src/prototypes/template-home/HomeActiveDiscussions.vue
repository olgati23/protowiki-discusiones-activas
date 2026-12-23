<script lang="ts">
// Share first-use feedback across module remounts until the page reloads.
const shownSubscriptionToasts = new Set<boolean>()
</script>

<script setup lang="ts">
/** Live noticeboard threads with subscriptions and focused filters. */
import { computed, onMounted, onUnmounted, ref, watch } from 'vue'
import { CdxButton, CdxCheckbox, CdxDialog, CdxToast, CdxToastContainer, CdxToggleButtonGroup } from '@wikimedia/codex'
import { cdxIconBell } from '@wikimedia/codex-icons'

import { useHomePersonalization } from './useHomePersonalization'
import HomeDiscussionCards from './HomeDiscussionCards.vue'
import HomeInterestsDialog from './HomeInterestsDialog.vue'
import HomeShowMore from './HomeShowMore.vue'
import { loadActiveDiscussions, type DiscussionCard } from './loadActiveDiscussions'
import { useModuleLoad } from './useModuleLoad'

const props = defineProps<{ feed?: boolean }>()
const emit = defineEmits<{
  'filter-summary-change': [summary: { interests: number; discussionTypes: number }]
}>()
const PAGE_SIZE = 3
const LAST_VIEWED_COMMENTS_KEY = 'active-discussion-last-viewed-comments'
const DISCUSSION_GROUPS = [
  {
    title: 'Discussion pages',
    options: [
      { label: 'User talk', description: 'Discussions between contributors.' },
      { label: 'Article talk', description: 'Discussions about improving an article.' },
      { label: 'WikiProject', description: 'Topic-specific discussions.' },
    ],
  },
  {
    title: 'Community pages',
    options: [
      { label: 'Teahouse', description: 'Help forum for new editors.' },
      {
        label: 'Village pump',
        description: 'Central forum for policies, technical issues, and proposals.',
      },
      {
        label: 'Centralized discussion',
        description: 'Discussions seeking wider community input.',
      },
    ],
  },
  {
    title: 'Help pages',
    options: [
      {
        label: 'Contents',
        description: 'FAQs and community support for reading and editing Wikipedia.',
      },
      { label: 'Directory', description: 'Help pages organized by topic.' },
    ],
  },
]

const {
  items: discussions,
  loading,
  error,
  reload,
} = useModuleLoad(
  () => 'all',
  (signal) => loadActiveDiscussions(signal),
)

const shown = ref(PAGE_SIZE)
const view = ref('all')
const subscriptions = ref(new Set<string>())
const pendingRemovals = ref(new Map<string, number>())
function clearPendingRemovals(): void {
  pendingRemovals.value.forEach((timer) => window.clearTimeout(timer))
  pendingRemovals.value.clear()
}
onUnmounted(clearPendingRemovals)
watch(view, (next) => {
  if (next === 'all') clearPendingRemovals()
})

const viewButtons = computed(() => {
  const all = { value: 'all', label: 'All' }
  if (!subscriptions.value.size && !pendingRemovals.value.size) return [all]
  return [
    all,
    { value: 'subscribed', label: String(subscriptions.value.size), ariaLabel: `Subscribed discussions (${subscriptions.value.size})`, icon: cdxIconBell },
  ]
})
const lastViewedComments = ref<Record<string, number>>({})
const { isVersionA, homeInterests } = useHomePersonalization()
const discussionInterests = ref<string[]>([])
const selectedInterests = computed(() => isVersionA.value ? homeInterests.value : discussionInterests.value)
const selectedDiscussionTypes = ref<string[]>([])
const draftDiscussionTypes = ref<string[]>([])
const interestDialogOpen = ref(false)
const typeDialogOpen = ref(false)
const filterSummary = computed(() => ({
  interests: selectedInterests.value.length,
  discussionTypes: selectedDiscussionTypes.value.length,
}))

watch(filterSummary, (summary) => emit('filter-summary-change', summary))
onMounted(() => emit('filter-summary-change', filterSummary.value))

if (typeof window !== 'undefined') {
  try {
    subscriptions.value = new Set(
      JSON.parse(localStorage.getItem('active-discussion-subscriptions') || '[]'),
    )
  } catch {
    subscriptions.value = new Set()
  }
  try {
    discussionInterests.value = JSON.parse(
      localStorage.getItem('active-discussion-interests') || '[]',
    )
  } catch {
    discussionInterests.value = []
  }
  try {
    const stored = JSON.parse(localStorage.getItem(LAST_VIEWED_COMMENTS_KEY) || '{}') as unknown
    if (stored && typeof stored === 'object' && !Array.isArray(stored)) {
      lastViewedComments.value = Object.fromEntries(
        Object.entries(stored).filter(
          (entry): entry is [string, number] =>
            typeof entry[1] === 'number' && Number.isFinite(entry[1]),
        ),
      )
    }
  } catch {
    lastViewedComments.value = {}
  }
}
watch(
  subscriptions,
  (value) => {
    localStorage.setItem('active-discussion-subscriptions', JSON.stringify([...value]))
  },
  { deep: true },
)
watch(
  discussionInterests,
  (value) => {
    localStorage.setItem('active-discussion-interests', JSON.stringify(value))
  },
  { deep: true },
)
watch(lastViewedComments, (value) => {
  localStorage.setItem(LAST_VIEWED_COMMENTS_KEY, JSON.stringify(value))
})

const subscriptionToast = ref<boolean | null>(null)

function toggleSubscription(key: string): void {
  const updated = new Set(subscriptions.value)
  if (updated.has(key)) {
    updated.delete(key)
    if (view.value === 'subscribed') {
      // Update the bell immediately but keep the card in place briefly.
      const timer = window.setTimeout(() => {
        pendingRemovals.value.delete(key)
        if (!subscriptions.value.size && !pendingRemovals.value.size) view.value = 'all'
      }, 1500)
      pendingRemovals.value.set(key, timer)
    }
  } else {
    window.clearTimeout(pendingRemovals.value.get(key))
    pendingRemovals.value.delete(key)
    updated.add(key)
  }
  subscriptions.value = updated

  const subscribed = updated.has(key)
  if (shownSubscriptionToasts.has(subscribed)) {
    subscriptionToast.value = null
    return
  }
  shownSubscriptionToasts.add(subscribed)
  subscriptionToast.value = subscribed
}

const filtered = computed(() => {
  let items = discussions.value
  if (selectedInterests.value.length) {
    const topics = new Set(selectedInterests.value.flatMap((title) => topicsForInterest(title)))
    const terms = selectedInterests.value.map((title) => title.toLowerCase())
    items = items.filter(
      (card) =>
        card.interests.some((topic) => topics.has(topic)) ||
        terms.some((term) => card.title.toLowerCase().includes(term)),
    )
  }
  if (selectedDiscussionTypes.value.length) {
    items = items.filter((card) => selectedDiscussionTypes.value.includes(card.discussionType))
  }
  if (view.value === 'subscribed') {
    items = items.filter((card) => subscriptions.value.has(card.key) || pendingRemovals.value.has(card.key))
  }
  return items
})
const newCommentKeys = computed(
  () =>
    new Set(
      discussions.value
        .filter((card) => {
          const lastViewedCount = lastViewedComments.value[card.key]
          return lastViewedCount !== undefined && card.comments > lastViewedCount
        })
        .map((card) => card.key),
    ),
)
const visible = computed(() => (props.feed ? filtered.value : filtered.value.slice(0, shown.value)))
const hasMore = computed(() => shown.value < filtered.value.length)
const expanded = computed(() => shown.value > PAGE_SIZE)
function openTypeDialog(): void {
  draftDiscussionTypes.value = [...selectedDiscussionTypes.value]
  typeDialogOpen.value = true
}
function applyTypes(): void {
  selectedDiscussionTypes.value = [...draftDiscussionTypes.value]
  typeDialogOpen.value = false
}
function cancelTypes(): void {
  typeDialogOpen.value = false
}
function openInterestPicker(): void {
  interestDialogOpen.value = true
}
function recordDiscussionOpen(card: DiscussionCard): void {
  const updated = { ...lastViewedComments.value, [card.key]: card.comments }
  lastViewedComments.value = updated
  localStorage.setItem(LAST_VIEWED_COMMENTS_KEY, JSON.stringify(updated))
}

const root = ref<HTMLElement | null>(null)
function collapse(): void {
  shown.value = PAGE_SIZE
  const el = root.value
  if (el && el.getBoundingClientRect().top < 0) el.scrollIntoView({ block: 'start' })
}

defineExpose({ openInterestPicker, openTypeDialog })

function topicsForInterest(title: string): string[] {
  const topicRules: Array<[RegExp, string]> = [
    [/art|music|film|culture|language|literature|television|theatre/i, 'Culture'],
    [/country|city|geography|island|ocean|earth|continent|river|mountain/i, 'Geography'],
    [/history|historical|century|war|king|empire|ancient/i, 'History'],
    [/nature|animal|plant|climate|environment|biology|species/i, 'Nature'],
    [/science|physics|chemistry|medicine|space|astronomy|planet/i, 'Science'],
    [/technology|software|computer|internet|engineering/i, 'Technology'],
  ]
  return topicRules.flatMap(([pattern, topic]) => (pattern.test(title) ? [topic] : []))
}
</script>

<template>
  <div ref="root" class="home-active-discussions">
    <CdxToastContainer />
    <CdxToast
      v-if="subscriptionToast !== null"
      :key="String(subscriptionToast)"
      type="success"
      auto-dismiss
      @user-dismissed="subscriptionToast = null"
      @auto-dismissed="subscriptionToast = null"
    >
      <template v-if="subscriptionToast">
        <strong>You have subscribed!</strong><br />
        You will receive notifications about new comments in this topic.
      </template>
      <template v-else>
        <strong>You have unsubscribed.</strong><br />
        You will no longer receive notifications about new comments in this topic.
      </template>
    </CdxToast>
    <div class="home-active-discussions__controls">
      <CdxToggleButtonGroup
        v-model="view"
        :buttons="viewButtons"
      />
    </div>

    <div v-if="error" class="home-active-discussions__error">
      <p>Couldn't load this section.</p>
      <CdxButton weight="quiet" @click="reload">Try again</CdxButton>
    </div>

    <p v-else-if="!loading && !filtered.length" class="home-active-discussions__empty">
      <template v-if="view === 'subscribed'">No subscribed discussions yet. Select a discussion’s bell icon to get notified when new comments are added.</template>
      <template v-else>No discussions match these filters.</template>
    </p>

    <template v-else>
      <HomeDiscussionCards
        :cards="visible"
        :loading="loading"
        :skeletons="PAGE_SIZE"
        :feed="feed"
        :subscribed="subscriptions"
        :new-comment-keys="newCommentKeys"
        @toggle-subscription="toggleSubscription"
        @open-discussion="recordDiscussionOpen"
      />

      <HomeShowMore
        v-if="!feed"
        module="active-discussions"
        :has-more="hasMore"
        :expanded="expanded"
        :disabled="loading"
        @more="shown += PAGE_SIZE"
        @collapse="collapse"
      />
    </template>

    <HomeInterestsDialog
      :open="interestDialogOpen"
      :selected-interests="selectedInterests"
      @update:open="interestDialogOpen = $event"
      @update:selected-interests="discussionInterests = $event"
    />

    <CdxDialog
      v-model:open="typeDialogOpen"
      class="home-active-discussions__types-dialog"
      use-close-button
      stacked-actions
      title="Select types of discussions"
      close-button-label="Close"
      :dismissable="true"
      :primary-action="{ label: 'Done', actionType: 'progressive' }"
      :default-action="{ label: 'Cancel' }"
      @primary="applyTypes"
      @default="cancelTypes"
    >
      <section
        v-for="group in DISCUSSION_GROUPS"
        :key="group.title"
        class="home-active-discussions__type-group"
      >
        <h3>{{ group.title }}</h3>
        <CdxCheckbox
          v-for="option in group.options"
          :key="option.label"
          v-model="draftDiscussionTypes"
          :input-value="option.label"
        >
          {{ option.label }}
          <small class="home-active-discussions__type-description">{{ option.description }}</small>
        </CdxCheckbox>
      </section>
    </CdxDialog>
  </div>
</template>

<style scoped>
.home-active-discussions__controls {
  display: flex;
  min-height: 32px;
  align-items: center;
  gap: var(--spacing-100);
  margin-bottom: var(--spacing-75);
}

.home-active-discussions__controls :deep(.cdx-toggle-button-group .cdx-toggle-button) {
  height: 32px;
  min-height: 32px;
  padding-block: 0;
}

/* Codex renders the group root as a block with inline buttons. The icon-only
   button then sits on a different baseline from the text button. Flex keeps
   both controls on one shared vertical centerline. */
.home-active-discussions__controls :deep(.cdx-toggle-button-group) {
  display: inline-flex;
  align-items: center;
  vertical-align: top;
}

.home-active-discussions__type-group + .home-active-discussions__type-group {
  margin-top: var(--spacing-100);
}
.home-active-discussions__type-group h3 {
  margin: 0 0 var(--spacing-50);
  font-size: var(--font-size-medium);
  line-height: var(--line-height-medium);
  font-weight: var(--font-weight-bold);
}
.home-active-discussions__type-group :deep(.cdx-checkbox) {
  display: block;
  margin-top: var(--spacing-50);
}
.home-active-discussions__type-description {
  display: block;
  color: var(--color-subtle);
}
.home-active-discussions__error,
.home-active-discussions__empty {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: var(--spacing-50);
  margin: 0;
  color: var(--color-subtle);
}
.home-active-discussions__error p {
  margin: 0;
}
</style>

<style>
/* Keep the underlying cards from showing through the dialog backdrop. */
.cdx-dialog-backdrop:has(.home-active-discussions__types-dialog) {
  background-color: var(--background-color-base);
}
</style>
