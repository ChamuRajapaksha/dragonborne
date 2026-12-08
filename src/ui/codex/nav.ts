/**
 * Codex tab navigation helpers.
 *
 * Pure lookups over the static CODEX_TABS metadata so the shell and WorldScene
 * can resolve tabs by id/shortcut without duplicating the tab list.
 */

import { CODEX_TABS } from './types'
import type { CodexTabId, CodexTabMeta } from './types'

const TAB_BY_ID = new Map<CodexTabId, CodexTabMeta>(CODEX_TABS.map((tab) => [tab.id, tab]))
const TAB_BY_SHORTCUT = new Map<string, CodexTabMeta>(
  CODEX_TABS.map((tab) => [tab.shortcut.toLowerCase(), tab]),
)

export function codexTabMeta(id: CodexTabId): CodexTabMeta {
  const tab = TAB_BY_ID.get(id)
  if (!tab) throw new Error(`Unknown codex tab: ${id}`)
  return tab
}

export function findCodexTabById(value: unknown): CodexTabMeta | undefined {
  if (typeof value !== 'string') return undefined
  return TAB_BY_ID.get(value as CodexTabId)
}

export function findCodexTabByShortcut(key: string): CodexTabMeta | undefined {
  return TAB_BY_SHORTCUT.get(key.toLowerCase())
}

export function codexTabIds(): readonly CodexTabId[] {
  return CODEX_TABS.map((tab) => tab.id)
}
