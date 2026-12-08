import { describe, expect, it } from 'vitest'
import { HUD_QUICK_ACTIONS } from './quickActions'

describe('HUD_QUICK_ACTIONS', () => {
  it('lists the five codex actions in order', () => {
    expect(HUD_QUICK_ACTIONS.map((action) => action.action)).toEqual([
      { type: 'codex', tab: 'pack' },
      { type: 'codex', tab: 'crafting' },
      { type: 'codex', tab: 'journal' },
      { type: 'codex', tab: 'standing' },
      { type: 'codex', tab: 'character' },
    ])
  })

  it('has unique ids and labels', () => {
    expect(new Set(HUD_QUICK_ACTIONS.map((action) => action.id)).size).toBe(HUD_QUICK_ACTIONS.length)
    expect(new Set(HUD_QUICK_ACTIONS.map((action) => action.label)).size).toBe(HUD_QUICK_ACTIONS.length)
  })
})
