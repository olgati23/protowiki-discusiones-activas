import { computed, ref, watch } from 'vue'
import { useRoute } from 'vue-router'

const key = 'home-personalization-interests'
function readInterests(): string[] {
  try {
    const saved = JSON.parse(localStorage.getItem(key) || '[]')
    return Array.isArray(saved) ? saved.filter((item) => typeof item === 'string') : []
  } catch {
    return []
  }
}

const homeInterests = ref(readInterests())
watch(homeInterests, (items) => localStorage.setItem(key, JSON.stringify(items)))

export function useHomePersonalization() {
  const route = useRoute()
  const isVersionA = computed(() =>
    /^\/template-home(\/|$)/.test(route.path) &&
    (!route.query.version || route.query.version === 'A'),
  )
  return { isVersionA, homeInterests }
}
