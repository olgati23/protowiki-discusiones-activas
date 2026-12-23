<script setup lang="ts">
/**
 * A module's list of discussion cards: Codex `CdxCard`s with no thumbnail — the
 * thread, its noticeboard, then its comments and when — opening the thread on
 * Wikipedia in a new tab. While loading it shows flat skeletons of the same
 * shape. As a `feed` (a module's own page) the cards are divider rows.
 */
import { CdxButton, CdxCard, CdxIcon, CdxInfoChip } from '@wikimedia/codex'
import {
  cdxIconBell,
  cdxIconBellOutline,
  cdxIconInfo,
  cdxIconSpeechBubble,
  cdxIconUserAvatarOutline,
} from '@wikimedia/codex-icons'

import type { DiscussionCard } from './loadActiveDiscussions'

defineProps<{
  cards: readonly DiscussionCard[]
  loading?: boolean
  /** Skeletons shown while loading. */
  skeletons: number
  /** Divider rows rather than outlined cards (a module's own page). */
  feed?: boolean
  subscribed?: ReadonlySet<string>
  /** Discussions opened before their comment count increased. */
  newCommentKeys?: ReadonlySet<string>
}>()

const emit = defineEmits<{
  'toggle-subscription': [key: string]
  'open-discussion': [card: DiscussionCard]
}>()
</script>

<template>
  <div class="home-discussion-cards" :class="{ 'home-feed': feed }" :aria-busy="loading">
    <template v-if="loading">
      <div v-for="index in skeletons" :key="index" class="home-card-skeleton" aria-hidden="true" />
    </template>

    <CdxCard
      v-for="card in cards"
      v-else
      :key="card.key"
      class="home-discussion-cards__card"
      :separation="feed ? 'divider' : undefined"
    >
      <template #title>
        <div
          class="home-discussion-cards__title-content"
          :class="{
            'home-discussion-cards__title-content--has-chip':
              card.chip || newCommentKeys?.has(card.key),
          }"
        >
          <div
            v-if="card.chip || newCommentKeys?.has(card.key)"
            class="home-discussion-cards__status-row"
          >
            <CdxInfoChip
              :status="card.chipEmphasis ? 'notice' : 'subtle'"
              :icon="card.chipEmphasis ? cdxIconInfo : undefined"
            >
              {{ card.chip || 'New' }}
            </CdxInfoChip>
          </div>
          <a
            class="home-discussion-cards__title"
            :href="card.href"
            target="_blank"
            rel="noopener noreferrer"
            @click="emit('open-discussion', card)"
          >
            {{ card.title }}
          </a>
          <CdxButton
            class="home-discussion-cards__subscribe"
            action="progressive"
            weight="quiet"
            :aria-label="
              subscribed?.has(card.key) ? 'Unsubscribe from discussion' : 'Subscribe to discussion'
            "
            :aria-pressed="subscribed?.has(card.key) || false"
            @click.stop="emit('toggle-subscription', card.key)"
          >
            <CdxIcon :icon="subscribed?.has(card.key) ? cdxIconBell : cdxIconBellOutline" />
          </CdxButton>
        </div>
      </template>
      <template #description>{{ card.board }}</template>
      <template #supporting-text>
        <span class="home-discussion-cards__supporting">
          <span
            class="home-discussion-cards__stat"
            role="img"
            :aria-label="`${card.comments} ${card.comments === 1 ? 'comment' : 'comments'}`"
          >
            <CdxIcon :icon="cdxIconSpeechBubble" aria-hidden="true" />
            <span aria-hidden="true">{{ card.comments }}</span>
          </span>
          <span
            class="home-discussion-cards__stat"
            role="img"
            :aria-label="`${card.participants} ${card.participants === 1 ? 'participant' : 'participants'}`"
          >
            <CdxIcon :icon="cdxIconUserAvatarOutline" aria-hidden="true" />
            <span aria-hidden="true">{{ card.participants }}</span>
          </span>
          <span class="home-discussion-cards__time">{{ card.ago }}</span>
        </span>
      </template>
    </CdxCard>
  </div>
</template>

<style scoped>
.home-discussion-cards {
  display: flex;
  flex-direction: column;
  gap: var(--spacing-50);
}

/*
 * CODEX+ CdxCard: no slot for a timestamp. The supporting line runs the full
 * width with the time at its far end, so it lands in the bottom corner.
 */
.home-discussion-cards__card :deep(.cdx-card__text) {
  flex-grow: 1;
}

.home-discussion-cards__supporting {
  display: flex;
  align-items: center;
  gap: var(--spacing-100);
}

.home-discussion-cards__stat {
  display: inline-flex;
  align-items: center;
  gap: var(--spacing-25);
  white-space: nowrap;
}

.home-discussion-cards__title-content {
  display: grid;
  grid-template-columns: minmax(0, 1fr) auto;
  grid-template-areas: 'title subscribe';
  align-items: center;
  column-gap: var(--spacing-50);
}

.home-discussion-cards__title-content--has-chip {
  grid-template-areas:
    'status subscribe'
    'title title';
  row-gap: var(--spacing-25);
}

.home-discussion-cards__status-row {
  grid-area: status;
  display: flex;
  align-items: center;
}

.home-discussion-cards__title {
  grid-area: title;
  color: inherit;
  text-decoration: none;
}

.home-discussion-cards__subscribe {
  grid-area: subscribe;
  align-self: center;
}

.home-discussion-cards__title:hover {
  text-decoration: underline;
}

.home-discussion-cards__status-row :deep(.cdx-info-chip__text) {
  font-weight: 400;
}

/* On the label's last line when the label wraps (the icon stays with its first). */
.home-discussion-cards__time {
  flex-shrink: 0;
  align-self: flex-end;
  margin-inline-start: auto;
  padding-inline-start: var(--spacing-50);
  white-space: nowrap;
}

/*
 * CODEX+ No skeleton / loading-placeholder component in Codex.
 * The card's own outline, empty. No fill and no motion. The height matches a
 * typical discussion card (title, noticeboard, comments).
 */
.home-card-skeleton {
  box-sizing: border-box;
  height: 107px;
  border: var(--border-width-base) var(--border-style-base) var(--border-color-base);
  border-radius: var(--border-radius-base);
  background-color: var(--background-color-base);
}

/* A feed: divider rows, so no gap between them, and skeletons are rows too (no outline, a rule between). */
.home-feed {
  gap: 0;
}

.home-feed .home-card-skeleton {
  border-width: 0;
  border-radius: 0;
}

.home-feed .home-card-skeleton + .home-card-skeleton {
  border-top-width: var(--border-width-base);
}
</style>
