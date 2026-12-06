import { describe, expect, it } from 'vitest'
import { KEY_HINTS, controlRows, keyHint, shortcutLabel } from './controls'
import type { ControlAction } from './controls'

describe('KEY_HINTS', () => {
  it('registers every action exactly once', () => {
    const actions = KEY_HINTS.map((hint) => hint.action)
    expect(actions.length).toBeGreaterThan(0)
    expect(new Set(actions).size).toBe(actions.length)
  })

  it('gives every hint a key, label, and description', () => {
    for (const hint of KEY_HINTS) {
      expect(hint.key.length).toBeGreaterThan(0)
      expect(hint.label.length).toBeGreaterThan(0)
      expect(hint.description.length).toBeGreaterThan(0)
    }
  })

  it('maps the menu actions to their keys', () => {
    expect(shortcutLabel('pack')).toBe('I')
    expect(shortcutLabel('crafting')).toBe('C')
    expect(shortcutLabel('journal')).toBe('J')
    expect(shortcutLabel('standing')).toBe('F')
    expect(shortcutLabel('character')).toBe('P')
    expect(shortcutLabel('hud')).toBe('H')
    expect(shortcutLabel('hud-settings')).toBe('G')
    expect(shortcutLabel('close')).toBe('Esc')
    expect(shortcutLabel('interact')).toBe('E')
  })
})

describe('keyHint', () => {
  it('returns the full hint for an action', () => {
    expect(keyHint('interact')).toMatchObject({ action: 'interact', key: 'E' })
  })

  it('returns undefined for an unknown action', () => {
    expect(keyHint('nope' as ControlAction)).toBeUndefined()
    expect(shortcutLabel('nope' as ControlAction)).toBe('')
  })
})

describe('controlRows', () => {
  it('preserves the requested order', () => {
    const rows = controlRows(['journal', 'pack', 'close'])
    expect(rows).toEqual([
      { action: 'journal', key: 'J', label: 'Journal' },
      { action: 'pack', key: 'I', label: 'Pack' },
      { action: 'close', key: 'Esc', label: 'Close' },
    ])
  })

  it('drops actions without a registered hint', () => {
    const rows = controlRows(['pack', 'nope' as ControlAction, 'interact'])
    expect(rows.map((row) => row.action)).toEqual(['pack', 'interact'])
  })

  it('returns an empty list for no actions', () => {
    expect(controlRows([])).toEqual([])
  })
})
