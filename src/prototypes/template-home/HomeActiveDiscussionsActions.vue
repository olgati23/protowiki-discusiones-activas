<script setup lang="ts">
import { CdxButton, CdxIcon } from '@wikimedia/codex'
import { cdxIconFilter, cdxIconInfo } from '@wikimedia/codex-icons'
import type { MenuButtonItemData, MenuItemValue } from '@wikimedia/codex'

import HomeModuleMenu from './HomeModuleMenu.vue'

defineProps<{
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
    <HomeModuleMenu
      :menu="menu"
      :trigger-icon="cdxIconFilter"
      trigger-label="Filter active discussions"
      @select="emit('select', $event)"
    />
    <CdxButton weight="quiet" aria-label="About Active discussions" @click="emit('about')">
      <CdxIcon :icon="cdxIconInfo" />
    </CdxButton>
  </div>
</template>

<style scoped>
.home-active-discussions-actions {
  display: flex;
  align-items: center;
  gap: var(--spacing-25);
}
</style>
