/**
 * Single source of truth for written keyboard hints.
 *
 * The HUD footer, codex tab rail, and onboarding copy all read from here so a
 * keybinding is only ever spelled out once. These are display hints only — the
 * actual bindings live in `WorldScene`.
 */

export type ControlAction =
  | 'pack'
  | 'crafting'
  | 'journal'
  | 'standing'
  | 'character'
  | 'hud'
  | 'hud-settings'
  | 'close'
  | 'interact'

export interface KeyHint {
  action: ControlAction
  /** Primary key label, e.g. `I` or `Esc`. */
  key: string
  /** Short label shown next to the keycap, e.g. `Pack`. */
  label: string
  /** One-line description for settings and help. */
  description: string
}

export const KEY_HINTS: readonly KeyHint[] = [
  { action: 'pack', key: 'I', label: 'Pack', description: 'Open the Pack tab' },
  { action: 'crafting', key: 'C', label: 'Craft', description: 'Open the Crafting tab' },
  { action: 'journal', key: 'J', label: 'Journal', description: 'Open the Journal tab' },
  { action: 'standing', key: 'F', label: 'Standing', description: 'Open the Standing tab' },
  { action: 'character', key: 'P', label: 'Hero', description: 'Open the Character tab' },
  { action: 'hud', key: 'H', label: 'HUD', description: 'Collapse or expand the HUD' },
  { action: 'hud-settings', key: 'G', label: 'Settings', description: 'Open HUD settings' },
  { action: 'close', key: 'Esc', label: 'Close', description: 'Close the topmost overlay' },
  { action: 'interact', key: 'E', label: 'Interact', description: 'Talk, mine, or use a station' },
]

const KEY_HINT_BY_ACTION: ReadonlyMap<ControlAction, KeyHint> = new Map(
  KEY_HINTS.map((hint) => [hint.action, hint]),
)

export function keyHint(action: ControlAction): KeyHint | undefined {
  return KEY_HINT_BY_ACTION.get(action)
}

/** Returns the display key for an action, or an empty string if unknown. */
export function shortcutLabel(action: ControlAction): string {
  return KEY_HINT_BY_ACTION.get(action)?.key ?? ''
}

export interface ControlRow {
  action: ControlAction
  key: string
  label: string
}

/**
 * Projects an ordered list of actions into render-ready rows, dropping any
 * action that has no registered hint.
 */
export function controlRows(actions: readonly ControlAction[]): ControlRow[] {
  const rows: ControlRow[] = []
  for (const action of actions) {
    const hint = KEY_HINT_BY_ACTION.get(action)
    if (hint) rows.push({ action: hint.action, key: hint.key, label: hint.label })
  }
  return rows
}
