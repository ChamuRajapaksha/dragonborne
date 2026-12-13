/**
 * Public codex API.
 *
 * One import surface for the tabbed field journal: the static tab metadata and
 * navigation helpers, the registry of ready-to-mount tabs, the pure shell
 * markup, and the shell lifecycle (`openCodex`/`closeCodex`/`activeCodexTab`).
 * `WorldScene` and any other surface wire the codex through here.
 */

export { CODEX_TABS } from './types'
export type {
  CodexTabId,
  CodexTabMeta,
  CodexContext,
  CodexTabHandle,
  CodexTabDefinition,
} from './types'

export { codexTabIds, codexTabMeta, findCodexTabById, findCodexTabByShortcut } from './nav'
export { codexTabDefinition, codexTabDefinitions } from './registry'
export { shellMarkup } from './shellMarkup'
export type { ShellMarkupOptions } from './shellMarkup'
export { activeCodexTab, closeCodex, isCodexOpen, openCodex } from './shell'
