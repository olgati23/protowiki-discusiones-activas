<script setup lang="ts">
import { CdxDialog } from '@wikimedia/codex'

const props = defineProps<{ open: boolean }>()
const emit = defineEmits<{ 'update:open': [open: boolean] }>()
</script>

<template>
  <CdxDialog
    :open="props.open"
    class="home-active-discussions-about-dialog"
    title="About Active discussions"
    use-close-button
    close-button-label="Close"
    :dismissable="true"
    @update:open="emit('update:open', $event)"
  >
    <p>
      Stay up to date with the latest discussions and join the conversation with other Wikipedia
      editors.
    </p>
  </CdxDialog>
</template>

<style scoped>
.home-active-discussions-about-dialog :deep(.cdx-dialog__body) {
  padding-top: 0;
}

.home-active-discussions-about-dialog p {
  margin: 0;
}
</style>
