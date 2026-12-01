import { beforeEach, describe, expect, it, vi } from 'vitest'
import { defaultHudPreferences, HUD_PREFERENCES_KEY, normalizeHudPreferences } from './config'
import { loadHudPreferences, saveHudPreferences } from './storage'

function installMockStorage(): Storage {
  const store = new Map<string, string>()
  const storage: Storage = {
    get length() { return store.size },
    clear: () => store.clear(),
    getItem: (key) => store.get(key) ?? null,
    key: (index) => Array.from(store.keys())[index] ?? null,
    removeItem: (key) => { store.delete(key) },
    setItem: (key, value) => { store.set(key, String(value)) },
  }
  vi.stubGlobal('localStorage', storage)
  return storage
}

describe('hud preferences', () => {
  beforeEach(() => {
    installMockStorage()
  })

  it('returns defaults when nothing is saved', () => {
    expect(loadHudPreferences()).toEqual(defaultHudPreferences())
  })

  it('normalizes partial/invalid saved data', () => {
    localStorage.setItem(
      HUD_PREFERENCES_KEY,
      JSON.stringify({ version: 99, panelOpen: false, visible: { gold: false, nope: true } }),
    )
    const prefs = loadHudPreferences()
    expect(prefs.panelOpen).toBe(false)
    expect(prefs.visible.gold).toBe(false)
    expect(prefs.visible.level).toBe(true)
    expect('nope' in prefs.visible).toBe(false)
  })

  it('saves and reloads preferences', () => {
    const prefs = defaultHudPreferences()
    prefs.compact = true
    prefs.visible.stats = true
    saveHudPreferences(prefs)
    expect(loadHudPreferences()).toMatchObject({ compact: true, visible: { stats: true } })
  })

  it('normalizeHudPreferences handles non-object input', () => {
    expect(normalizeHudPreferences(null)).toEqual(defaultHudPreferences())
    expect(normalizeHudPreferences('bad')).toEqual(defaultHudPreferences())
  })
})
