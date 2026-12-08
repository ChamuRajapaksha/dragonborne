import { describe, expect, it } from 'vitest'
import { CODEX_TABS } from './types'
import { codexTabIds, codexTabMeta, findCodexTabById, findCodexTabByShortcut } from './nav'

describe('codexTabMeta', () => {
  it('returns the metadata for each tab id', () => {
    for (const tab of CODEX_TABS) {
      expect(codexTabMeta(tab.id)).toEqual(tab)
    }
  })
})

describe('findCodexTabById', () => {
  it('finds tabs by id', () => {
    expect(findCodexTabById('pack')?.id).toBe('pack')
    expect(findCodexTabById('journal')?.label).toBe('Journal')
  })

  it('returns undefined for unknown values', () => {
    expect(findCodexTabById('nope')).toBeUndefined()
    expect(findCodexTabById('')).toBeUndefined()
    expect(findCodexTabById(null)).toBeUndefined()
    expect(findCodexTabById(42)).toBeUndefined()
  })
})

describe('findCodexTabByShortcut', () => {
  it('finds tabs by shortcut key', () => {
    expect(findCodexTabByShortcut('I')?.id).toBe('pack')
    expect(findCodexTabByShortcut('j')?.id).toBe('journal')
    expect(findCodexTabByShortcut('P')?.id).toBe('character')
  })

  it('returns undefined for unknown keys', () => {
    expect(findCodexTabByShortcut('x')).toBeUndefined()
    expect(findCodexTabByShortcut('')).toBeUndefined()
  })
})

describe('codexTabIds', () => {
  it('returns ids in menu order', () => {
    expect(codexTabIds()).toEqual(['character', 'pack', 'crafting', 'journal', 'standing'])
  })
})
