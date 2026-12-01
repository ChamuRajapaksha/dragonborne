import { HUD_PREFERENCES_KEY, defaultHudPreferences, normalizeHudPreferences } from './config'
import type { HudPreferences } from './types'

export function loadHudPreferences(): HudPreferences {
  try {
    const raw = localStorage.getItem(HUD_PREFERENCES_KEY)
    if (!raw) return defaultHudPreferences()
    return normalizeHudPreferences(JSON.parse(raw) as unknown)
  } catch {
    return defaultHudPreferences()
  }
}

export function saveHudPreferences(prefs: HudPreferences): void {
  try {
    localStorage.setItem(HUD_PREFERENCES_KEY, JSON.stringify(prefs))
  } catch {
    // Ignore quota/private mode failures; HUD still works in-memory.
  }
}
