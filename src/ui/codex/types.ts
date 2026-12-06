/**
 * Codex types and tab metadata.
 *
 * The codex is one tabbed field journal. This module owns the vocabulary the
 * shell and tab modules share: the tab id union, the static tab metadata used by
 * the rail and quick actions, and the mount lifecycle contract. Tab content is
 * captured later by each `CodexTabDefinition`.
 */

import type { Character } from '../../character/types'
import type { CraftStationId } from '../../crafting/types'
import { shortcutLabel } from '../controls'
import type { IconId } from '../icons'

export type CodexTabId = 'character' | 'pack' | 'crafting' | 'journal' | 'standing'

export interface CodexTabMeta {
  id: CodexTabId
  label: string
  icon: IconId
  /** Display key that opens this tab, sourced from the shared key hints. */
  shortcut: string
  /** One-line description for the tab rail and footer. */
  hint: string
}

export interface CodexContext {
  character: Character
  /** Hand is always available. Workbench is added only when the player is at one. */
  availableStations: readonly CraftStationId[]
}

/** Owns every subscription, timer, and DOM listener a tab created. */
export interface CodexTabHandle {
  destroy(): void
}

export interface CodexTabDefinition extends CodexTabMeta {
  mount(root: HTMLElement, context: CodexContext): CodexTabHandle
}

/** The five codex tabs, in menu order. */
export const CODEX_TABS: readonly CodexTabMeta[] = [
  {
    id: 'character',
    label: 'Character',
    icon: 'character',
    shortcut: shortcutLabel('character'),
    hint: 'Stats, gear, and class',
  },
  {
    id: 'pack',
    label: 'Pack',
    icon: 'pack',
    shortcut: shortcutLabel('pack'),
    hint: 'Items, hotbar, and equipment',
  },
  {
    id: 'crafting',
    label: 'Crafting',
    icon: 'crafting',
    shortcut: shortcutLabel('crafting'),
    hint: 'Hand and workbench recipes',
  },
  {
    id: 'journal',
    label: 'Journal',
    icon: 'journal',
    shortcut: shortcutLabel('journal'),
    hint: 'Quests and tracked objectives',
  },
  {
    id: 'standing',
    label: 'Standing',
    icon: 'standing',
    shortcut: shortcutLabel('standing'),
    hint: 'Faction ties and prices',
  },
]
