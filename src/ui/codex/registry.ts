/**
 * Codex tab registry.
 *
 * Joins the static tab metadata from `types.ts` with each tab's mount function, so
 * the shell only needs to look up a ready-to-mount `CodexTabDefinition` by id. Adding
 * a tab means one metadata entry plus one mount wired here; nothing in the shell
 * changes.
 */

import { CODEX_TABS } from './types'
import type { CodexTabDefinition, CodexTabId } from './types'
import { mountCharacterTab } from './tabs/character'
import { mountCraftingTab } from './tabs/crafting'
import { mountJournalTab } from './tabs/journal'
import { mountPackTab } from './tabs/pack'
import { mountStandingTab } from './tabs/standing'

const MOUNTS: Record<CodexTabId, CodexTabDefinition['mount']> = {
  character: mountCharacterTab,
  pack: mountPackTab,
  crafting: mountCraftingTab,
  journal: mountJournalTab,
  standing: mountStandingTab,
}

/** The five tabs in rail order, each with its mount function attached. */
export const CODEX_TAB_DEFINITIONS: readonly CodexTabDefinition[] = CODEX_TABS.map((meta) => ({
  ...meta,
  mount: MOUNTS[meta.id],
}))

const DEFINITION_BY_ID = new Map<CodexTabId, CodexTabDefinition>(
  CODEX_TAB_DEFINITIONS.map((definition) => [definition.id, definition]),
)

export function codexTabDefinition(id: CodexTabId): CodexTabDefinition {
  const definition = DEFINITION_BY_ID.get(id)
  if (!definition) throw new Error(`Unknown codex tab: ${id}`)
  return definition
}

export function codexTabDefinitions(): readonly CodexTabDefinition[] {
  return CODEX_TAB_DEFINITIONS
}
