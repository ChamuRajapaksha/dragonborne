import { describe, expect, it } from 'vitest'
import { shortcutLabel } from '../controls'
import { ICON_IDS } from '../icons'
import { CODEX_TABS } from './types'
import type { CodexTabDefinition, CodexTabHandle } from './types'

describe('CODEX_TABS', () => {
  it('lists the five tabs in menu order', () => {
    expect(CODEX_TABS.map((tab) => tab.id)).toEqual([
      'character',
      'pack',
      'crafting',
      'journal',
      'standing',
    ])
  })

  it('has unique ids and shortcuts', () => {
    expect(new Set(CODEX_TABS.map((tab) => tab.id)).size).toBe(CODEX_TABS.length)
    expect(new Set(CODEX_TABS.map((tab) => tab.shortcut)).size).toBe(CODEX_TABS.length)
  })

  it('uses icons from the shared catalog', () => {
    for (const tab of CODEX_TABS) {
      expect(ICON_IDS).toContain(tab.icon)
    }
  })

  it('sources each shortcut from the shared key hints', () => {
    for (const tab of CODEX_TABS) {
      expect(tab.shortcut).toBe(shortcutLabel(tab.id))
    }
  })

  it('gives every tab a label and hint', () => {
    for (const tab of CODEX_TABS) {
      expect(tab.label.length).toBeGreaterThan(0)
      expect(tab.hint.length).toBeGreaterThan(0)
    }
  })
})

describe('CodexTabDefinition', () => {
  it('pairs tab metadata with a mount that returns a disposable handle', () => {
    let destroyed = false
    const handle: CodexTabHandle = {
      destroy() {
        destroyed = true
      },
    }
    const definition: CodexTabDefinition = {
      id: 'pack',
      label: 'Pack',
      icon: 'pack',
      shortcut: 'I',
      hint: 'Items',
      mount: () => handle,
    }

    const root = {} as HTMLElement
    const mounted = definition.mount(root, {
      character: {
        id: 'c1',
        name: 'Bran',
        classId: 'warrior',
        stats: {},
        createdAt: '2026-01-01T00:00:00.000Z',
      },
      availableStations: ['hand'],
    })

    expect(mounted).toBe(handle)
    mounted.destroy()
    expect(destroyed).toBe(true)
  })
})
