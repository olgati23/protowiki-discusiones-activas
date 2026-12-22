<script setup lang="ts">
import { computed, onMounted, onUnmounted, ref } from 'vue'
import { useRoute } from 'vue-router'
import { cdxIconHome, cdxIconArrowDown } from '@wikimedia/codex-icons'
import { CdxButton, CdxIcon, CdxInfoChip, CdxMessage } from '@wikimedia/codex'

import ChromeWrapper from '@/components/chrome/ChromeWrapper.vue'
import SpecialPageWrapper from '@/components/SpecialPageWrapper.vue'
import { useConfig } from '@/composables/useConfig'
import { globalSkin } from '@/theme'
import HomeActiveDiscussions from '../template-home/HomeActiveDiscussions.vue'
import HomeActiveDiscussionsAboutDialog from '../template-home/HomeActiveDiscussionsAboutDialog.vue'
import HomeActiveDiscussionsActions from '../template-home/HomeActiveDiscussionsActions.vue'
import HomeDailyReads from '../template-home/HomeDailyReads.vue'
import HomeImpact from '../template-home/HomeImpact.vue'
import HomeMentor from '../template-home/HomeMentor.vue'
import HomeModuleMenu from '../template-home/HomeModuleMenu.vue'
import HomePageHeader from '../template-home/HomePageHeader.vue'
import HomeReviewChanges from '../template-home/HomeReviewChanges.vue'
import HomeSectionFrame from '../template-home/HomeSectionFrame.vue'
import HomeSuggestedEdits from '../template-home/HomeSuggestedEdits.vue'
import {
  activeDiscussionsFilterMenu,
  DAILY_READS_MENU,
  REVIEW_CHANGES_MENU,
  SUGGESTED_EDITS_MENU,
} from '../template-home/homeModuleMenus'
import { MENTOR_CONTENT } from '../template-home/mentorContent'
import { useHomeMentor } from '../template-home/useHomeMentor'

definePage({
  meta: {
    title: 'Home with Active discussions at bottom',
    description: 'Home prototype with Active discussions at the bottom of the page.',
    category: 'template',
    platform: 'web',
    order: 5.6,
    icon: cdxIconHome,
  },
})

const { pageTitle, user } = useConfig()
const route = useRoute()
const version = computed(() => {
  const queryVersion = route.query.version
  return queryVersion === 'B' || queryVersion === 'C' || queryVersion === 'D'
    ? queryVersion
    : 'A'
})
const isSplit = computed(() => globalSkin.value === 'desktop')
const showEditorModules = computed(() => user.value === 'experienced' || user.value === 'real')
const activeSection = ref<HTMLElement | null>(null)
const showJumpButton = ref(true)
let activeSectionObserver: IntersectionObserver | undefined
const activeDiscussions = ref<InstanceType<typeof HomeActiveDiscussions> | null>(null)
const aboutDialogOpen = ref(false)
const activeDiscussionFilterSummary = ref({ interests: 0, discussionTypes: 0 })
const activeDiscussionFilterMenu = computed(() =>
  activeDiscussionsFilterMenu(activeDiscussionFilterSummary.value),
)

const {
  isAssigned: isMentorAssigned,
  assign: assignMentor,
  optOut: optOutOfMentor,
} = useHomeMentor()
const mentorTitle = computed(() =>
  isMentorAssigned.value ? MENTOR_CONTENT.assigned.title : MENTOR_CONTENT.unassigned.title,
)
const mentorMenu = computed(() => ({
  items: isMentorAssigned.value
    ? [{ value: 'opt-out', label: 'Opt out of mentorship' }]
    : [{ value: 'get-mentor', label: MENTOR_CONTENT.unassigned.action }],
  footer: { value: 'about', label: 'About mentors' },
}))

function updateActiveDiscussionFilterSummary(summary: {
  interests: number
  discussionTypes: number
}): void {
  activeDiscussionFilterSummary.value = summary
}

function onActiveDiscussionsMenuSelect(value: string | number): void {
  if (value === 'interests') activeDiscussions.value?.openInterestPicker()
  if (value === 'discussion-types') activeDiscussions.value?.openTypeDialog()
}

function onMentorMenuSelect(value: string | number): void {
  if (value === 'opt-out') optOutOfMentor()
  if (value === 'get-mentor') assignMentor()
}

function scrollToActiveDiscussions(): void {
  showJumpButton.value = false
  activeSection.value?.scrollIntoView({
    behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth',
    block: 'start',
  })
}

onMounted(() => {
  if (!activeSection.value) return

  activeSectionObserver = new IntersectionObserver(([entry]) => {
    if (entry?.isIntersecting) {
      showJumpButton.value = false
      activeSectionObserver?.disconnect()
      activeSectionObserver = undefined
    }
  })
  activeSectionObserver.observe(activeSection.value)
})

onUnmounted(() => activeSectionObserver?.disconnect())
</script>

<template>
  <ChromeWrapper :last-edited-notice="false">
    <SpecialPageWrapper
      :title="null"
      class="home-bottom-discussions-page"
      :class="{ 'home-bottom-discussions-page--link-version': version === 'D' }"
    >
      <HomePageHeader :title="pageTitle" />

      <CdxMessage
        v-if="version === 'C'"
        class="home-bottom-discussions-top-message"
        type="notice"
        allow-user-dismiss
      >
        Discover the
        <a href="#active-discussions" @click.prevent="scrollToActiveDiscussions">new module</a>
      </CdxMessage>
      <a
        v-else-if="version === 'D'"
        class="home-bottom-discussions-top-link"
        href="#active-discussions"
        @click.prevent="scrollToActiveDiscussions"
      >
        Explore a new module
        <CdxIcon :icon="cdxIconArrowDown" />
      </a>

      <div class="home-columns" :class="{ 'home-columns--split': isSplit }">
        <div class="home-modules home-modules--main">
          <HomeSectionFrame id="suggested-edits" title="Suggested edits">
            <template #actions>
              <HomeModuleMenu :menu="SUGGESTED_EDITS_MENU" />
            </template>
            <HomeSuggestedEdits />
          </HomeSectionFrame>

          <HomeSectionFrame id="daily-reads" title="Daily reads">
            <template #actions>
              <HomeModuleMenu :menu="DAILY_READS_MENU" />
            </template>
            <HomeDailyReads />
          </HomeSectionFrame>

          <HomeSectionFrame v-if="showEditorModules" id="review-changes" title="Review changes">
            <template #actions>
              <HomeModuleMenu :menu="REVIEW_CHANGES_MENU" />
            </template>
            <HomeReviewChanges />
          </HomeSectionFrame>
        </div>

        <div class="home-modules home-modules--side">
          <HomeSectionFrame id="impact" title="Your impact">
            <HomeImpact />
          </HomeSectionFrame>

          <HomeSectionFrame id="mentor" :title="mentorTitle">
            <template #actions>
              <HomeModuleMenu :menu="mentorMenu" @select="onMentorMenuSelect" />
            </template>
            <HomeMentor />
          </HomeSectionFrame>
        </div>
      </div>

      <section
        id="active-discussions"
        ref="activeSection"
        class="home-bottom-discussions-section"
        aria-labelledby="active-discussions-heading"
      >
        <div class="home-bottom-discussions-section__header">
          <div class="home-bottom-discussions-section__title">
            <span class="home-bottom-discussions-new-chip">
              <CdxInfoChip status="notice">New</CdxInfoChip>
            </span>
            <h2 id="active-discussions-heading">Active discussions</h2>
          </div>
          <HomeActiveDiscussionsActions
            :menu="activeDiscussionFilterMenu"
            @select="onActiveDiscussionsMenuSelect"
            @about="aboutDialogOpen = true"
          />
        </div>
        <HomeActiveDiscussions
          ref="activeDiscussions"
          @filter-summary-change="updateActiveDiscussionFilterSummary"
        />
      </section>

      <CdxButton
        v-if="showJumpButton && version === 'A'"
        class="home-bottom-discussions-jump"
        action="progressive"
        weight="normal"
        aria-label="Go to new active discussions"
        @click="scrollToActiveDiscussions"
      >
        <CdxIcon :icon="cdxIconArrowDown" />
        New
      </CdxButton>
      <CdxButton
        v-else-if="showJumpButton && version === 'B'"
        class="home-bottom-discussions-jump home-bottom-discussions-jump--codex-chip"
        action="progressive"
        weight="normal"
        aria-label="Go to new active discussions"
        @click="scrollToActiveDiscussions"
      >
        <CdxIcon :icon="cdxIconArrowDown" />
        Discover a new module
      </CdxButton>

      <HomeActiveDiscussionsAboutDialog v-model:open="aboutDialogOpen" />
    </SpecialPageWrapper>
  </ChromeWrapper>
</template>

<style scoped>
.home-bottom-discussions-page {
  padding-bottom: var(--spacing-300);
}

.home-bottom-discussions-page[data-skin='mobile'] {
  padding-inline: var(--spacing-100);
}

.home-bottom-discussions-page[data-skin='desktop'] {
  max-width: calc(984px + 2 * var(--spacing-150));
}

.home-bottom-discussions-page--link-version :deep(.home-page-header) {
  margin-bottom: 0;
}

.home-columns {
  display: flex;
  flex-direction: column;
  gap: var(--spacing-200);
}

.home-columns--split {
  display: grid;
  grid-template-columns: minmax(0, 3fr) minmax(0, 2fr);
  align-items: start;
  column-gap: var(--spacing-200);
}

.home-modules {
  display: flex;
  flex-direction: column;
  gap: var(--spacing-200);
}

.home-bottom-discussions-page[data-skin='desktop'] .home-modules {
  gap: var(--spacing-300);
  margin-top: var(--spacing-100);
}

.home-bottom-discussions-section {
  display: flex;
  flex-direction: column;
  gap: var(--spacing-100);
  margin-top: var(--spacing-300);
  scroll-margin-top: var(--spacing-100);
}

.home-bottom-discussions-section__header,
.home-bottom-discussions-section__title {
  display: flex;
  align-items: center;
}

.home-bottom-discussions-section__header {
  justify-content: space-between;
  gap: var(--spacing-100);
  min-height: var(--min-size-interactive-pointer);
}

.home-bottom-discussions-section__title {
  gap: var(--spacing-50);
  min-width: 0;
}

.home-bottom-discussions-section__title h2 {
  margin: 0;
  font-family: var(--font-family-base);
  font-size: var(--font-size-large);
  font-weight: var(--font-weight-bold);
  line-height: var(--line-height-large);
  color: var(--color-base);
}

.home-bottom-discussions-new-chip {
  --border-color-notice: var(--color-progressive);
  display: inline-flex;
}

.home-bottom-discussions-jump {
  position: fixed;
  z-index: 20;
  inset-inline-start: 50%;
  inset-inline-end: auto;
  inset-block-end: 12px;
  transform: translateX(-50%);
  display: inline-flex;
  align-items: center;
  gap: var(--spacing-50);
  min-height: var(--min-size-interactive-pointer);
  padding-inline: var(--spacing-100);
  border-radius: var(--border-radius-pill);
  font-size: var(--font-size-medium);
  font-weight: var(--font-weight-bold);
}

.home-bottom-discussions-jump--codex-chip {
  box-sizing: border-box;
  width: fit-content;
  min-width: 0;
  height: auto;
  min-height: 0;
  border-radius: var(--border-radius-pill);
  gap: var(--spacing-25);
  padding: 2px 7px;
  color: var(--color-base) !important;
  font-size: 12px;
  line-height: 16px;
  font-weight: var(--font-weight-normal);
}

.home-bottom-discussions-jump--codex-chip :deep(.cdx-icon) {
  width: 12px;
  height: 12px;
  min-width: 12px;
  min-height: 12px;
  color: var(--color-progressive);
}

.home-bottom-discussions-page[data-skin='mobile'] .home-bottom-discussions-jump--codex-chip {
  font-size: var(--font-size-small);
  line-height: var(--line-height-small);
}

.home-bottom-discussions-jump--codex-chip:focus-visible {
  outline: 2px solid var(--border-color-progressive--focus);
  outline-offset: 2px;
}

.home-bottom-discussions-top-message {
  margin-block: var(--spacing-100);
}

.home-bottom-discussions-top-link {
  display: flex;
  align-items: center;
  gap: var(--spacing-50);
  width: fit-content;
  margin-block: 0;
  padding-block: 12px;
  font-size: var(--font-size-medium);
  color: var(--color-progressive);
  font-weight: var(--font-weight-normal);
  line-height: var(--line-height-large);
  text-decoration: none;
}

.home-bottom-discussions-top-link :deep(.cdx-icon) {
  color: var(--color-progressive);
}

.home-bottom-discussions-top-link:hover {
  text-decoration: underline;
}

.home-bottom-discussions-top-message {
  padding: var(--spacing-100);
}

.home-bottom-discussions-top-message :deep(.cdx-message__content) {
  font-size: var(--font-size-medium);
  line-height: var(--line-height-medium);
}

.home-bottom-discussions-top-message a {
  color: var(--color-progressive);
  text-decoration: none;
}

.home-bottom-discussions-top-message a:hover {
  text-decoration: underline;
}

@media (max-width: 767px) {
  .home-columns--split {
    grid-template-columns: minmax(0, 1fr);
    row-gap: var(--spacing-200);
  }
}
</style>
