/**
 * The modules' "…" menus (`HomeModuleMenu`), shared by the Home and the modules'
 * own pages. The picks don't lead anywhere yet. Mentor's menu changes with its
 * state, so it lives with the module (`index.vue`).
 */
import { cdxIconConfigure, cdxIconLevelOne } from '@wikimedia/codex-icons'

export const SUGGESTED_EDITS_MENU = {
  items: [
    { value: 'interests', label: 'Interests', icon: cdxIconConfigure },
    { value: 'edit-types', label: 'Types of edits', icon: cdxIconLevelOne },
  ],
  footer: { value: 'about', label: 'About suggested edits' },
}

export const ACTIVE_DISCUSSIONS_MENU = {
  items: [
    { value: 'interests', label: 'Interests', icon: cdxIconConfigure },
    { value: 'discussion-types', label: 'Discussion types', icon: cdxIconLevelOne },
  ],
  footer: { value: 'about', label: 'About Active discussions' },
}

/** Version B exposes the same filters from a dedicated filter control. */
export function activeDiscussionsFilterMenu(summary: {
  interests: number
  discussionTypes: number
}) {
  const supportingText = (count: number) => (count === 0 ? 'None selected' : `${count} selected`)

  return {
    items: [
      {
        ...ACTIVE_DISCUSSIONS_MENU.items[0],
        description: supportingText(summary.interests),
      },
      {
        ...ACTIVE_DISCUSSIONS_MENU.items[1],
        description: supportingText(summary.discussionTypes),
      },
    ],
  }
}

export const DAILY_READS_MENU = {
  items: [{ value: 'interests', label: 'Interests', icon: cdxIconConfigure }],
  footer: { value: 'about', label: 'About daily reads' },
}

export const REVIEW_CHANGES_MENU = {
  items: [{ value: 'personalization', label: 'Personalization', icon: cdxIconConfigure }],
  footer: { value: 'about', label: 'About review changes' },
}
