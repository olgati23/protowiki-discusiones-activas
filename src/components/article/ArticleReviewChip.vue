<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref, useId, watch } from 'vue'
import { CdxInfoChip, CdxPopover } from '@wikimedia/codex'
import { cdxIconInfo } from '@wikimedia/codex-icons'

const props = defineProps<{ articleTitle: string }>()
const open = ref(false)
const anchor = ref<HTMLButtonElement | null>(null)
const panelId = `article-review-${useId()}`

function closeOutside(event: PointerEvent) {
  if (!(event.target instanceof Node)) return
  if (anchor.value?.contains(event.target)) return
  if (document.getElementById(panelId)?.contains(event.target)) return
  open.value = false
}

watch(() => props.articleTitle, () => { open.value = false })
onMounted(() => document.addEventListener('pointerdown', closeOutside))
onBeforeUnmount(() => document.removeEventListener('pointerdown', closeOutside))
</script>

<template>
  <button
    ref="anchor"
    type="button"
    class="article-review-chip"
    aria-label="Unreviewed: learn about this article's review status"
    aria-haspopup="dialog"
    :aria-expanded="open"
    :aria-controls="open ? panelId : undefined"
    @click="open = !open"
  >
    <CdxInfoChip status="notice" :icon="cdxIconInfo">Unreviewed</CdxInfoChip>
  </button>
  <CdxPopover
    v-model:open="open"
    :anchor="anchor"
    title="This article is unreviewed"
    use-close-button
    close-button-label="Close review status"
    placement="bottom-start"
    use-bottom-sheet="never"
    class="article-review-popover"
  >
    <div :id="panelId">
      <p class="article-review-popover__description">
        This page has not yet been reviewed by
        <a href="https://en.wikipedia.org/wiki/Wikipedia:New_pages_patrol">New Pages Patrol (NPP)</a>.
      </p>
    </div>
  </CdxPopover>
</template>

<style scoped>
.article-review-chip {
  display: inline-flex;
  padding: 0;
  border: 0;
  border-radius: var(--border-radius-pill, 9999px);
  background: transparent;
  cursor: pointer;
}

.article-review-chip :deep(.cdx-info-chip) {
  color: var(--color-base);
  background-color: var(--background-color-neutral-subtle);
  border-color: var(--border-color-base);
}

.article-review-chip :deep(.cdx-icon) {
  color: inherit;
}

.article-review-chip:hover :deep(.cdx-info-chip) {
  background-color: var(--background-color-interactive);
}

.article-review-chip:focus-visible {
  outline: 2px solid var(--color-progressive);
  outline-offset: 2px;
}

.article-review-popover__description {
  margin: 0;
}
</style>

<style>
.article-review-popover.cdx-popover {
  width: min(280px, calc(100vw - 32px));
}
</style>
