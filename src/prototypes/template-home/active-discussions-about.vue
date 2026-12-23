<script setup lang="ts">
import { computed } from 'vue'
import { useRoute } from 'vue-router'
import { cdxIconHome } from '@wikimedia/codex-icons'

import ChromeWrapper from '@/components/chrome/ChromeWrapper.vue'
import SpecialPageWrapper from '@/components/SpecialPageWrapper.vue'
import { preservedQueryFromLocationQuery } from '@/appearance/url-query'

import HomeSubpageHeader from './HomeSubpageHeader.vue'

definePage({
  meta: {
    title: 'About Active discussions',
    description: 'Learn about the Active discussions module.',
    category: 'template',
    platform: 'web',
    order: 5.6,
    icon: cdxIconHome,
  },
})

const route = useRoute()
const backTo = computed(() => ({
  path: route.query.returnTo === 'module' ? '/template-home/active-discussions' : '/template-home',
  query: {
    ...preservedQueryFromLocationQuery(route.query),
    version: route.query.version === 'C' ? 'C' : route.query.version === 'B' ? 'B' : 'A',
  },
}))
</script>

<template>
  <ChromeWrapper :last-edited-notice="false" :show-footer="false">
    <template #header>
      <HomeSubpageHeader title="About Active discussions" :back-to="backTo" />
    </template>

    <SpecialPageWrapper :title="null" class="active-discussions-about">
      <section class="active-discussions-about__content">
        <h2>About Active discussions</h2>
        <p>
          Find conversations with recent activity on Wikipedia’s community noticeboards. Open a
          discussion to read and contribute, or select its bell to subscribe and follow it here.
        </p>
      </section>
    </SpecialPageWrapper>
  </ChromeWrapper>
</template>

<style scoped>
.active-discussions-about__content {
  max-width: 45rem;
}

.active-discussions-about__content h2 {
  margin: 0 0 var(--spacing-75);
  font-size: var(--font-size-large);
  line-height: var(--line-height-large);
}

.active-discussions-about__content p {
  margin: 0;
}
</style>
