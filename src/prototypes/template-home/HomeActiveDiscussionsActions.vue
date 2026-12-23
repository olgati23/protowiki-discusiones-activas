<script setup lang="ts">
import { CdxButton, CdxIcon } from '@wikimedia/codex'
import { cdxIconFilter, cdxIconInfo } from '@wikimedia/codex-icons'
import type { MenuButtonItemData, MenuItemValue } from '@wikimedia/codex'

import { useHomePersonalization } from './useHomePersonalization'
import { ACTIVE_DISCUSSIONS_MENU } from './homeModuleMenus'
import HomeContentMenu from './HomeContentMenu.vue'
import HomeModuleMenu from './HomeModuleMenu.vue'

const { isVersionA } = useHomePersonalization()

defineProps<{
  typeCount?: number
  menu: {
    items: readonly MenuButtonItemData[]
  }
}>()

const emit = defineEmits<{
  select: [value: MenuItemValue]
  about: []
}>()
</script>

<template>
  <div class="home-active-discussions-actions">
    <template v-if="isVersionA">
      <CdxButton
        weight="quiet"
        :aria-label="typeCount ? `Filter by discussion types, ${typeCount} selected` : 'Filter by discussion types'"
        @click="emit('select', 'discussion-types')"
      >
        <CdxIcon :icon="cdxIconFilter" />
        <span v-if="typeCount">{{ typeCount }}</span>
      </CdxButton>
      <HomeContentMenu
        :menu="ACTIVE_DISCUSSIONS_MENU"
        @select="emit('about')"
      />
    </template>
    <template v-else>
      <HomeModuleMenu
        :menu="menu"
        :trigger-icon="cdxIconFilter"
        trigger-label="Filter active discussions"
        @select="emit('select', $event)"
      />
      <CdxButton weight="quiet" aria-label="About Active discussions" @click="emit('about')">
        <CdxIcon :icon="cdxIconInfo" />
      </CdxButton>
    </template>
  </div>
</template>

<style scoped>
.home-active-discussions-actions {
  display: flex;
  align-items: center;
  gap: var(--spacing-25);
}
</style>
