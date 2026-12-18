import { computed, ref, watch, type Ref } from 'vue'

// Shared across article-header mounts; reloading keeps the current visit's state.
const storageKey = 'protowiki-review-sequence'
let saved: { title: string; visit: number } = { title: '', visit: -1 }
try {
  const value = JSON.parse(sessionStorage.getItem(storageKey) || 'null')
  if (typeof value?.title === 'string' && Number.isInteger(value?.visit) && value.visit >= 0) {
    saved = value
  }
} catch { /* Storage may be unavailable in private previews. */ }
const currentTitle = ref(saved.title)
const visit = ref(saved.visit)

export function useArticleReviewSequence(title: Readonly<Ref<string>>) {
  watch(title, (value) => {
    const normalized = value.trim().replaceAll('_', ' ')
    if (!normalized || normalized === currentTitle.value) return
    currentTitle.value = normalized
    visit.value += 1
    try {
      sessionStorage.setItem(storageKey, JSON.stringify({ title: normalized, visit: visit.value }))
    } catch { /* Keep navigation working without storage. */ }
  }, { immediate: true })

  return computed(() => Math.floor(Math.max(0, visit.value) / 2) % 2 === 0)
}
