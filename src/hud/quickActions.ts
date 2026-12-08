import type { UiAction } from '../ui/actions'

export interface HudQuickAction {
  id: string
  label: string
  icon: string
  action: UiAction
}

export const HUD_QUICK_ACTIONS: readonly HudQuickAction[] = [
  { id: 'pack', label: 'Pack', icon: 'pack', action: { type: 'codex', tab: 'pack' } },
  { id: 'craft', label: 'Craft', icon: 'crafting', action: { type: 'codex', tab: 'crafting' } },
  { id: 'journal', label: 'Journal', icon: 'journal', action: { type: 'codex', tab: 'journal' } },
  { id: 'standing', label: 'Standing', icon: 'standing', action: { type: 'codex', tab: 'standing' } },
  { id: 'character', label: 'Hero', icon: 'character', action: { type: 'codex', tab: 'character' } },
]
