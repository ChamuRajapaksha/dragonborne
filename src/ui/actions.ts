/**
 * Typed UI actions: the seam between DOM controls (HUD quick bar, footers) and
 * `WorldScene`.
 *
 * DOM markup has no reference to the Phaser scene. Instead it dispatches a
 * `UiAction` on a small module-local event bus; the scene subscribes once and
 * decides what each action means. Keeping the bus off `window` makes it easy to
 * unit test and avoids leaking game events into the global namespace.
 */

import { CODEX_TABS } from './codex/types'
import type { CodexTabId } from './codex/types'

export type UiAction =
  | { type: 'codex'; tab: CodexTabId }
  | { type: 'toggle-hud' }
  | { type: 'hud-settings' }

export const UI_ACTION_EVENT = 'dragonborne:ui-action'

const CODEX_TAB_IDS: readonly CodexTabId[] = CODEX_TABS.map((tab) => tab.id)

function isCodexTabId(value: unknown): value is CodexTabId {
  return typeof value === 'string' && (CODEX_TAB_IDS as readonly string[]).includes(value)
}

/** Narrows arbitrary event detail to a well-formed `UiAction`. */
export function isUiAction(value: unknown): value is UiAction {
  if (!value || typeof value !== 'object') return false
  const action = value as { type?: unknown; tab?: unknown }
  switch (action.type) {
    case 'codex':
      return isCodexTabId(action.tab)
    case 'toggle-hud':
    case 'hud-settings':
      return true
    default:
      return false
  }
}

const bus = new EventTarget()

export function dispatchUiAction(action: UiAction): void {
  bus.dispatchEvent(new CustomEvent<UiAction>(UI_ACTION_EVENT, { detail: action }))
}

/**
 * Subscribes to UI actions and returns an unsubscribe function. Malformed
 * details are ignored so a stray event can never crash the scene.
 */
export function subscribeUiActions(handler: (action: UiAction) => void): () => void {
  const listener = (event: Event): void => {
    const detail = (event as CustomEvent<unknown>).detail
    if (isUiAction(detail)) handler(detail)
  }
  bus.addEventListener(UI_ACTION_EVENT, listener)
  return () => {
    bus.removeEventListener(UI_ACTION_EVENT, listener)
  }
}
