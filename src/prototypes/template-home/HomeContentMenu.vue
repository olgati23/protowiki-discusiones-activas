<script setup lang="ts">
import { computed, ref } from 'vue'
import type { MenuButtonItemData, MenuItemValue } from '@wikimedia/codex'
import HomeModuleMenu from './HomeModuleMenu.vue'
import HomeInterestsDialog from './HomeInterestsDialog.vue'
import { useHomePersonalization } from './useHomePersonalization'

const props = defineProps<{
  menu: { items: readonly MenuButtonItemData[]; footer: MenuButtonItemData }
}>()
const emit = defineEmits<{ select: [value: MenuItemValue] }>()
const { isVersionA, homeInterests } = useHomePersonalization()
const open = ref(false)
const menu = computed(() => {
  if (!isVersionA.value) return props.menu
  return {
    ...props.menu,
    items: props.menu.items
      .filter(({ value }) => value !== 'discussion-types')
      .map((item) => item.value === 'interests' || item.value === 'personalization'
        ? { ...item, value: 'personalize-home', label: 'Personalize Home', description: undefined }
        : item),
  }
})
function select(value: MenuItemValue) {
  if (value === 'personalize-home') open.value = true
  else emit('select', value)
}
</script>

<template>
  <HomeModuleMenu :menu="menu" @select="select" />
  <HomeInterestsDialog
    v-if="isVersionA"
    v-model:open="open"
    v-model:selected-interests="homeInterests"
    title="Personalize Home"
  />
</template>
